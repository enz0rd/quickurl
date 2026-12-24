import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { ValidateAPIKey, ValidateToken } from "@/lib/auth";
import { hasActivePlan } from "@/lib/plan";
import { importLinksSchema, MAX_IMPORT_LINKS } from "@/lib/schema";

export async function POST(request: Request) {
  try {
    let userId = "";
    try {
      const token = await ValidateToken(request);

      if (!token) {
        return NextResponse.json({ error: "Invalid token" }, { status: 401 });
      }

      if (
        typeof token.token === "object" &&
        token.token !== null &&
        "id" in token.token
      ) {
        userId = (token.token as any).id;
      }
    } catch {
      const token = request.headers.get("Authorization");
      const apiKey = await ValidateAPIKey(token!);

      if (!apiKey.valid) {
        return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
      }

      userId = apiKey.key!.id;
    }

    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      }
    });
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!(await hasActivePlan(userId))) {
      return NextResponse.json(
        { error: "User does not have permission to import links" },
        { status: 403 }
      );
    }

    const body = await request.json().catch(() => null);
    // o tamanho é checado antes do Zod para não validar listas gigantes
    if (!Array.isArray(body) || body.length === 0 || body.length > MAX_IMPORT_LINKS) {
      return NextResponse.json(
        { error: `Send between 1 and ${MAX_IMPORT_LINKS} links` },
        { status: 400 }
      );
    }

    const parsed = importLinksSchema.safeParse(body);
    if (!parsed.success) {
      const row = Number(parsed.error.issues[0].path[0]) + 1;
      return NextResponse.json(
        { error: `Invalid link at row ${row}: only http and https URLs are accepted` },
        { status: 400 }
      );
    }

    const fiveDays = () => new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
    const linksToCreate = parsed.data.map((link) => {
      const expDate = link.expDate ? new Date(link.expDate) : fiveDays();
      return {
        slug: Math.random().toString(36).slice(2, 8),
        originalUrl: link.originalUrl,
        uses: 0,
        timesUsed: 0,
        expDate: Number.isNaN(expDate.getTime()) ? fiveDays() : expDate,
        userId,
      };
    });

    await prisma.shortUrl.createMany({
      data: linksToCreate,
    });

    return NextResponse.json(
      { message: "Links imported successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error importing links:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
