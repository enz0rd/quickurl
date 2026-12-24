import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hasActivePlan } from "@/lib/plan";
import { verifySessionToken } from "@/lib/session";

export async function GET(request: Request) {
  const session = verifySessionToken(request.headers.get("Authorization"));
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const userId = session.id;
    const isPro = await hasActivePlan(userId);
    const permissions = {
      allowEdit: isPro,
      allowDA: isPro,
      allowQRCode: isPro,
      allowExport: isPro,
      allowImport: isPro,
    };

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        twoFAEnabled: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ ...user, permissions}, { status: 200 });
  } catch (error) {
    console.error("Error fetching user:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
