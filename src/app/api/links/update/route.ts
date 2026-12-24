import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { hasActivePlan } from "@/lib/plan";
import { verifySessionToken } from "@/lib/session";
import type { Prisma } from "@/generated/prisma";
import bcrypt from "bcrypt";
import { ValidateAPIKey, ValidateToken } from "@/lib/auth";
import { editLinkSchema } from "@/lib/schema";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const slug = searchParams.get("slug");
    if (!slug) {
      return NextResponse.json(
        {
          message: "Missing 'slug' parameter",
        },
        { status: 400 }
      );
    }

    const session = verifySessionToken(req.headers.get("Authorization"));
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.id;
    if (!(await hasActivePlan(userId))) {
      return NextResponse.json({ error: "User does not have permission to edit links" }, { status: 403 });
    }

    const linkData = await prisma.shortUrl.findUnique({
      where: {
        slug: slug,
        userId,
      },
      include: {
        group: {
          select: {
            id: true,
            name: true,
            shortName: true,
          }
        },
      }
    });

    if (!linkData) {
      return NextResponse.json(
        {
          message: "Could not find a link with this slug",
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        id: linkData.id,
        slug: linkData.slug,
        originalUrl: linkData.originalUrl,
        uses: linkData.uses,
        expDate: linkData.expDate,
        userId: linkData.userId,
        createdAt: linkData.createdAt,
        updatedAt: linkData.updatedAt,
        group: linkData.group,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.log("Error fetching link data: " + error.message);
    return NextResponse.json(
      {
        message: "Internal server error",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const oldSlug = searchParams.get("slug");
    const body = await req.json().catch(() => ({}));

    if (!oldSlug) {
      return NextResponse.json(
        {
          message: "Missing 'slug' parameter",
        },
        { status: 400 }
      );
    }
    let userId = "";
    try {
      const token = await ValidateToken(req);

      if (!token) {
        return NextResponse.json({ error: "Invalid token" }, { status: 401 });
      }

      if (typeof token.token === "object" && token.token !== null && "id" in token.token) {
        userId = (token.token as any).id;
      }
    } catch {
      const token = req.headers.get("Authorization");
      const apiKey = await ValidateAPIKey(token!);

      if (!apiKey.valid) {
        return NextResponse.json({ error: "Invalid API key" }, { status: 401 });
      }

      userId = apiKey.key!.id;
    }

    // vale para sessão e API key: só os campos do schema chegam ao banco
    const parsed = editLinkSchema.safeParse(body.dataToUpdate);
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message || "Invalid input";
      return NextResponse.json({ error: "Invalid input", message }, { status: 400 });
    }

    if (!(await hasActivePlan(userId))) {
      return NextResponse.json({ error: "User does not have permission to edit links" }, { status: 403 });
    }

    const check = await prisma.shortUrl.findUnique({
      where: {
        slug: oldSlug,
        userId,
      },
    });

    if (!check) {
      return NextResponse.json(
        {
          message: "Couldn't find a link with the slug provided",
        },
        { status: 404 }
      );
    }

    const { slug, originalUrl, groupId, expDate, uses, password } = parsed.data;

    if (slug) {
      const checkIfNewSlugExists = await prisma.shortUrl.findFirst({
        where: {
          slug,
          id: {
            not: check.id,
          },
        },
      });

      if (checkIfNewSlugExists) {
        return NextResponse.json(
          {
            message: "Slug already taken",
          },
          { status: 409 }
        );
      }
    }

    if (groupId) {
      const group = await prisma.shortUrlGroups.findFirst({ where: { id: groupId, ownerId: userId } });
      if (!group) {
        return NextResponse.json({ message: "Group not found" }, { status: 404 });
      }
    }

    const updateData: Prisma.ShortUrlUncheckedUpdateInput = { slug, originalUrl, groupId: groupId || undefined, uses };

    // destino novo precisa passar de novo pelo Safe Browsing
    if (originalUrl && originalUrl !== check.originalUrl) {
      updateData.isURLChecked = false;
      updateData.isMalicious = false;
      updateData.urlCheckedAt = null;
    }

    if (body.resetPassword) {
      updateData.password = null;
    } else if (password) {
      updateData.password = await bcrypt.hash(password, 10);
    }

    // string vazia remove a data de expiração
    if (expDate !== undefined) {
      const date = expDate.trim() === "" ? null : new Date(expDate + "T00:00:00.000Z");
      if (date && Number.isNaN(date.getTime())) {
        return NextResponse.json({ error: "Invalid input", message: "Invalid expiration date" }, { status: 400 });
      }
      updateData.expDate = date;
    }

    const patchedLink = await prisma.shortUrl.update({
      where: {
        slug: oldSlug,
      },
      data: updateData,
    });

    return NextResponse.json(
      {
        message: "Link updated successfully",
        data: patchedLink,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.log("Error fetching link data: " + error.message);
    return NextResponse.json(
      {
        message: "Internal server error",
      },
      { status: 500 }
    );
  }
}
