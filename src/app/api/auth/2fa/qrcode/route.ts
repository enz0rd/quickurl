import QRCode from "qrcode";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { encryptSecret, generate2FASecret } from "@/lib/2fa";
import { verifySessionToken } from "@/lib/session";

export async function POST(req: Request) {
  const session = verifySessionToken(req.headers.get("Authorization"));
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await prisma.user.findUnique({ where: { id: session.id } });
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  // Trocar o segredo de um 2FA ativo exige desativar antes (senha + código).
  if (user.twoFAEnabled) {
    return NextResponse.json({ error: "2FA is already enabled" }, { status: 409 });
  }

  const secret = generate2FASecret(user.email);

  if (!secret.otpauth_url?.startsWith("otpauth://")) {
    return NextResponse.json({ error: "Failed to generate OTP Auth URL" }, { status: 500 });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { twoFASecret: encryptSecret(secret.base32) },
  });

  const data = await QRCode.toDataURL(secret.otpauth_url);

  return NextResponse.json({ data, status: 200 });
}
