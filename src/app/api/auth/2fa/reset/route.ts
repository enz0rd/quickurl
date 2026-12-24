import { after, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { Reset2FA } from '@/lib/email';
import jwt from 'jsonwebtoken';
import { jwtSecret, verifyTwoFAChallenge } from '@/lib/session';
import { rateLimit } from '@/lib/rate-limit';

export async function POST(request: Request) {
    try {
        const { challenge } = await request.json().catch(() => ({}));

        // Só quem já passou pela senha pode pedir o reset: não há e-mail a adivinhar.
        const userId = verifyTwoFAChallenge(challenge);
        if (!userId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const limited = await rateLimit([{ key: `2fa-reset:${userId}`, max: 3, windowSeconds: 60 * 60 }]);
        if (limited) return limited;

        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user || !user.twoFAEnabled) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const token = jwt.sign({ userId: user.id, email: user.email }, jwtSecret(), { expiresIn: '15m' });
        const expDate = new Date(Date.now() + 15 * 60 * 1000);

        // create a record in database to validate token
        await prisma.reset2FAToken.upsert({
            where: { userId: user.id },
            create: { userId: user.id, resetToken: token, expDate },
            update: { resetToken: token, expDate }
        });

        after(async () => {
            const sent = await Reset2FA(user.email, token);
            if (sent.status !== 200) console.error("Failed to send 2FA reset email");
        });

        return NextResponse.json({ message: "An email was sent to confirm this action. Proceed to your email inbox." }, { status: 200 });
    } catch (error) {
        console.error("Error in 2FA reset route:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
