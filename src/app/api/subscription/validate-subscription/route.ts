import Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import jwt from 'jsonwebtoken';
import { jwtSecret, verifySessionToken } from "@/lib/session";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: "2025-06-30.basil",
});

export async function POST(req: Request) {
    try {
        const auth = verifySessionToken(req.headers.get("Authorization"));
        if (!auth) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const session_id = req.headers.get("stripe-session");
        if (!session_id) {
            return NextResponse.json({ error: "Session ID is required" }, { status: 400 });
        }

        const session = await stripe.checkout.sessions.retrieve(session_id, {
            expand: ["subscription", "customer"],
        }).catch(() => null);

        const subscription = session?.subscription as Stripe.Subscription | null | undefined;
        const customer = session?.customer as Stripe.Customer | null | undefined;
        if (!session || !subscription || !customer) {
            return NextResponse.json({ error: "Subscription not found" }, { status: 404 });
        }

        // no_payment_required: trial ou desconto integral
        if (session.status !== "complete" || !["paid", "no_payment_required"].includes(session.payment_status)) {
            return NextResponse.json({ error: "Payment not completed" }, { status: 402 });
        }

        const user = await prisma.user.findUnique({ where: { id: auth.id } });
        // sessões antigas não têm client_reference_id: aí vale o customer do usuário
        const owns = session.client_reference_id
            ? session.client_reference_id === auth.id
            : Boolean(user?.stripeCustomerId) && user?.stripeCustomerId === customer.id;
        if (!user || !owns) {
            return NextResponse.json({ error: "Subscription not found" }, { status: 404 });
        }
        const payload = { id: auth.id };

        await prisma.user.update({
            where: { id: payload.id },
            data: { stripeCustomerId: customer.id },
        });

        const createdDate = new Date(subscription.created * 1000);
        const periodEndDate = new Date(createdDate);
        periodEndDate.setMonth(createdDate.getMonth() + 1);

        await prisma.subscription.upsert({
            where: { userId: payload.id },
            update: {
                stripeSubscriptionId: subscription.id,
                stripePriceId: subscription.items.data[0].price.id,
                status: subscription.status,
                currentPeriodEnd: periodEndDate,
            },
            create: {
                userId: payload.id,
                stripeSubscriptionId: subscription.id,
                stripePriceId: subscription.items.data[0].price.id,
                status: subscription.status,
                currentPeriodEnd: periodEndDate,
            },
        });

        const secret = jwtSecret();
        const checkUserPlan = await prisma.subscription.findUnique({ where: { userId: payload.id } });
        let userPlan = null;
        if (checkUserPlan && (checkUserPlan.status === 'active' || checkUserPlan.status === 'trialing')) {
            userPlan = jwt.sign({ planId: btoa(checkUserPlan.stripeSubscriptionId) }, secret);
        } else {
            userPlan = jwt.sign({ planId: btoa('free') }, secret);
        }

        return NextResponse.json({ userPlan: userPlan, message: "Subscription validated successfully" }, { status: 200 });

    } catch (error) {
        console.error("Subscription error:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
