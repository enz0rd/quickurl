import { NextResponse } from "next/server";
import Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { verifySessionToken } from "@/lib/session";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: '2025-06-30.basil',
});

export async function POST(request: Request) {
    try {
        const auth = verifySessionToken(request.headers.get("Authorization"));
        if (!auth) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const { plan } = await request.json().catch(() => ({}));
        if (!plan) {
            return NextResponse.json({ error: 'Plan is required' }, { status: 400 });
        }

        const userId = auth.id;
        const user = await prisma.user.findUnique({ where: { id: userId } });
        if (!user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }
        // o customer vem do banco: o do token pode estar desatualizado
        let customerId = user.stripeCustomerId;

        if(!customerId) {
            const customer = await stripe.customers.create({ email: user.email });
            customerId = customer.id;
            await prisma.user.update({
                where: { id: userId },
                data: { stripeCustomerId: customerId }
            });
        }       

        const existingSubscription = await prisma.subscription.findFirst({
            where: {
                userId: userId,
                OR: [
                    { status: 'active' },
                    { status: 'trialing' }
                ],
            },
        });

        if (existingSubscription) {
            return NextResponse.json({ error: 'You already have an active subscription. You can manage it in your dashboard.' }, { status: 400 });
        }

        // get price id from env
        const priceId = process.env.STRIPE_PRICE_ID;

        if (!priceId) {
            console.error("ALERT - Stripe price ID is not set in environment variables.");
            return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
        }

        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            mode: 'subscription',
            customer: customerId,
            client_reference_id: userId,
            line_items: [{
                price: priceId,
                quantity: 1,
            }],
            success_url: `${process.env.PUBLIC_APP_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.PUBLIC_APP_URL}/cancel?session_id={CHECKOUT_SESSION_ID}`,
        });

        return NextResponse.json({ checkoutUrl: session.url }, { status: 200 });
    } catch (error) {
        console.error("Error creating checkout session:", error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}