import { NextResponse } from "next/server";
import Stripe from "stripe";
import jwt from 'jsonwebtoken';
import { prisma } from "@/lib/prisma";
import { jwtSecret, verifySessionToken } from "@/lib/session";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: '2025-06-30.basil',
});

export async function POST(request: Request) {
    try {
        const session = verifySessionToken(request.headers.get("Authorization"));
        if (!session) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
        const { subscriptionId } = await request.json().catch(() => ({}));

        if (typeof subscriptionId !== "string" || !subscriptionId) {
            return NextResponse.json({ error: "Subscription ID is required" }, { status: 400 });
        }

        // só a assinatura do próprio usuário
        const owned = await prisma.subscription.findFirst({
            where: { stripeSubscriptionId: subscriptionId, userId: session.id },
        });
        if (!owned) {
            return NextResponse.json({ error: "Subscription not found" }, { status: 404 });
        }
        // Cancel the subscription in Stripe
        const subscription = await stripe.subscriptions.cancel(subscriptionId, {
            invoice_now: true,
            prorate: true,
        });
        if (!subscription) {
            return NextResponse.json({ error: "Subscription not found" }, { status: 404 });
        }
        // Update the subscription in the database
        await prisma.subscription.update({
            where: { stripeSubscriptionId: subscription.id },
            data: {
                status: subscription.status,
                updatedAt: new Date(),
            },
        });

        const userPlan = jwt.sign({ planId: btoa("free")}, jwtSecret());

        return NextResponse.json({ success: true, userPlan }, { status: 200 });
    } catch (error) {
        console.error("Error canceling subscription:", error);
        return NextResponse.json({ error: "Internal server error" }, { status: 500 });
    }
}
