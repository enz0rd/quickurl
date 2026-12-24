import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { ValidateUserPlan } from '@/lib/plan';
import { jwtSecret, signSession, signTwoFAChallenge } from '@/lib/session';
import { clearRateLimit, clientIp, rateLimit } from '@/lib/rate-limit';

// Comparado quando o e-mail não existe, para o tempo de resposta não revelar a conta.
const DUMMY_HASH = bcrypt.hashSync('quickurl-dummy-password', 10);
const WINDOW = 15 * 60;

export async function POST(request: Request) {
    try {
        const body = await request.json().catch(() => ({}));
        const { email, password } = body;

        if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
            return NextResponse.json({ error: 'Username and password are required' }, { status: 400 });
        }

        const ip = clientIp(request);
        const account = email.trim().toLowerCase();
        const accountRules = [
            { key: `login:${ip}:${account}`, max: 5, windowSeconds: WINDOW },
            { key: `login-account:${account}`, max: 30, windowSeconds: 60 * 60 },
        ];
        const limited = await rateLimit([
            { key: `login-ip:${ip}`, max: 30, windowSeconds: WINDOW },
            ...accountRules,
        ]);
        if (limited) return limited;

        const check = await prisma.user.findUnique({
            where: { email }
        });

        const isPasswordValid = await bcrypt.compare(password, check?.password ?? DUMMY_HASH);
        if (!check || !isPasswordValid) {
            return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
        }

        await clearRateLimit(accountRules);

        if (check.twoFAEnabled) {
            return NextResponse.json({ twoFA: true, challenge: signTwoFAChallenge(check.id) }, { status: 200 });
        }

        const token = signSession(check);

        const subscription = await prisma.subscription.findUnique({ where: { userId: check.id } });
        let userPlan = null;
        // Atualizar status de assinatura
        if (subscription) {
            const fetched = await ValidateUserPlan(subscription.stripeSubscriptionId || '', check.id);
            if (fetched.error) {
                return NextResponse.json({ error: fetched.error }, { status: 500 });
            }

            userPlan = fetched.userPlan;
        } else {
            userPlan = jwt.sign({ planId: btoa('free') }, jwtSecret());
        }

        return NextResponse.json({ message: 'User logged in successfully', token: token, userPlan: userPlan }, { status: 200 });
    } catch (error) {
        console.error('Login error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
