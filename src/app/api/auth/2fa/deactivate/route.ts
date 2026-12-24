import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { prisma } from "@/lib/prisma";
import { verifySessionToken } from "@/lib/session";
import { clearRateLimit, rateLimit } from "@/lib/rate-limit";
import { consumeTotp, totpRules } from "@/lib/totp";

export async function POST(request: Request) {
    try {
        const session = verifySessionToken(request.headers.get("Authorization"));
        if (!session) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { password, code } = await request.json().catch(() => ({}));
        if (typeof password !== "string" || !password || typeof code !== "string" || !code) {
            return NextResponse.json({ error: "Password and 2FA code are required" }, { status: 400 });
        }

        const user = await prisma.user.findUnique({ where: { id: session.id } });
        if (!user) {
            return NextResponse.json({ error: "User not found" }, { status: 404 });
        }
        if (!user.twoFAEnabled || !user.twoFASecret) {
            return NextResponse.json({ error: "2FA not enabled" }, { status: 400 });
        }

        const rules = totpRules(user.id);
        const limited = await rateLimit(rules);
        if (limited) return limited;

        // 403 e não 401: o front trata 401 como sessão expirada
        if (!(await bcrypt.compare(password, user.password)) || !(await consumeTotp(user.id, code, user.twoFASecret))) {
            return NextResponse.json({ error: "Invalid password or code" }, { status: 403 });
        }
        await clearRateLimit(rules);

        await prisma.user.update({
            where: { id: user.id },
            data: { twoFAEnabled: false, twoFASecret: null },
        });
        return NextResponse.json({ success: true }, { status: 200 });
    } catch (error) {
        console.error(error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
