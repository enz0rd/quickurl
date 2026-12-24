import { prisma } from '@/lib/prisma';
import { NextResponse } from 'next/server';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { jwtSecret, signSession } from '@/lib/session';
import { clientIp, rateLimit } from '@/lib/rate-limit';
import { verifyTurnstile } from '@/lib/turnstile';
import { passwordProblem } from '@/lib/password';

export async function POST(request: Request) {
    try {
        const body = await request.json().catch(() => ({}));
        const { email, password, turnstile } = body;
        const { searchParams } = new URL(request.url);
        const redirectTo = searchParams.get('redirectTo') || '';

        if (typeof email !== 'string' || !email || !password) {
        return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
        }

        const limited = await rateLimit([{ key: `register-ip:${clientIp(request)}`, max: 10, windowSeconds: 60 * 60 }]);
        if (limited) return limited;

        // o captcha é o que impede usar esta rota para descobrir contas em massa
        if (!(await verifyTurnstile(turnstile))) {
            return NextResponse.json({ error: 'Invalid captcha' }, { status: 400 });
        }

        const problem = await passwordProblem(password);
        if (problem) {
            return NextResponse.json({ error: problem }, { status: 400 });
        }

        // User registration logic
        const check = await prisma.user.findUnique({
            where: { email }
        })

        if (check) {
            return NextResponse.json({ error: 'User already exists' }, { status: 409 });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        // Create new user
        const user = await prisma.user.create({
            data: { email, password: hashedPassword }
        })

        if (!user) {
            return NextResponse.json({ error: 'User registration failed' }, { status: 500 });
        }

        if(redirectTo !== '') {
            const token = signSession(user);
            const secret = jwtSecret();

            const checkUserPlan = await prisma.subscription.findUnique({ where: { userId: user.id } });
            let userPlan = null;
            if (checkUserPlan && (checkUserPlan.status === 'active' || checkUserPlan.status === 'trialing')) {
                userPlan = jwt.sign({ planId: btoa(checkUserPlan.stripeSubscriptionId) }, secret);
            } else {
                userPlan = jwt.sign({ planId: btoa('free') }, secret);
            }
    
            return NextResponse.json({ message: 'Proceeding to checkout', token: token, userPlan: userPlan }, { status: 200 });
        } else {
            return NextResponse.json({ message: 'User registered successfully' }, { status: 201 });
        }

    } catch (error) {
        console.error('Registration error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}