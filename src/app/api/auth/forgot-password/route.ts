import { after, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { prisma } from "@/lib/prisma";
import { ResetPasswordEmail } from "@/lib/email";
import { jwtSecret } from "@/lib/session";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { verifyTurnstile } from "@/lib/turnstile";

async function sendReset(email: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return;

    const resetToken = jwt.sign({ email: user.email }, jwtSecret(), { expiresIn: '15m' });
    const expDate = new Date(Date.now() + 15 * 60 * 1000);

    // create a record in database to validate token
    await prisma.resetPasswordToken.upsert({
        where: { userId: user.id },
        update: { resetToken, expDate },
        create: { userId: user.id, resetToken, expDate },
    });

    const sent = await ResetPasswordEmail(user.email, resetToken);
    if (sent.status !== 200) console.error("Failed to send password reset email");
}

export async function POST(request: Request) {
    try {
        const { email, turnstile } = await request.json().catch(() => ({}));
        if (typeof email !== "string" || !email) {
            return NextResponse.json({ error: "Email is required" }, { status: 400 });
        }

        const limited = await rateLimit([
            { key: `forgot-ip:${clientIp(request)}`, max: 10, windowSeconds: 15 * 60 },
            { key: `forgot-account:${email.trim().toLowerCase()}`, max: 3, windowSeconds: 60 * 60 },
        ]);
        if (limited) return limited;

        if (!(await verifyTurnstile(turnstile))) {
            return NextResponse.json({ error: "Invalid captcha" }, { status: 400 });
        }

        // Mesma resposta e mesmo tempo, exista a conta ou não.
        after(() => sendReset(email).catch((error) => console.error("Error sending password reset:", error)));

        return NextResponse.json({ message: "If an account exists for this email, a password reset link has been sent. Check your inbox to proceed" }, { status: 200 });
    } catch (error) {
        console.error("Error in POST /api/auth/forgot-password:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
