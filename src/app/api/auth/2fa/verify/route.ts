import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import { ValidateUserPlan } from "@/lib/plan";
import { jwtSecret, signSession, verifySessionToken, verifyTwoFAChallenge } from "@/lib/session";
import { clearRateLimit, clientIp, rateLimit } from "@/lib/rate-limit";
import { consumeTotp, totpRules } from "@/lib/totp";

const invalid = () => NextResponse.json({ error: "Invalid token" }, { status: 401 });

export async function POST(req: Request) {
    try {
        const authorization = req.headers.get("Authorization");
        const body = await req.json().catch(() => ({}));

        if (typeof body.code !== "string" || !body.code) {
            return NextResponse.json({ error: "Missing code" }, { status: 400 });
        }

        // Sem sessão: conclusão do login, exige o desafio emitido após a senha.
        // Com sessão: ativação do 2FA.
        let userId: string | null;
        if (authorization) {
            userId = verifySessionToken(authorization)?.id ?? null;
        } else {
            const limited = await rateLimit([{ key: `2fa-ip:${clientIp(req)}`, max: 30, windowSeconds: 15 * 60 }]);
            if (limited) return limited;
            userId = verifyTwoFAChallenge(body.challenge);
        }
        if (!userId) return invalid();

        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user || !user.twoFASecret || (!authorization && !user.twoFAEnabled)) return invalid();

        const rules = totpRules(user.id);
        const limited = await rateLimit(rules);
        if (limited) return limited;

        if (!(await consumeTotp(user.id, body.code, user.twoFASecret))) return invalid();

        await clearRateLimit(rules);

        if (authorization) {
            await prisma.user.update({
                where: { id: user.id },
                data: { twoFAEnabled: true },
            });
            return NextResponse.json({ success: true });
        }

        const token = signSession(user);

        const subscription = await prisma.subscription.findUnique({ where: { userId: user.id } });
        let userPlan = null;
        // Atualizar status de assinatura
        if (subscription) {
            const fetched = await ValidateUserPlan(subscription.stripeSubscriptionId || "", user.id);
            if (fetched.error) {
                return NextResponse.json({ error: fetched.error }, { status: 500 });
            }

            userPlan = fetched.userPlan;
        } else {
            userPlan = jwt.sign({ planId: btoa("free") }, jwtSecret());
        }

        return NextResponse.json({ message: "User logged in successfully", token, userPlan }, { status: 200 });
    } catch (error) {
        console.error("Error in 2FA verify route:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
