import { prisma } from "./prisma";
import { verifySessionToken } from "./session";

// undefined sem header; lança se não for uma sessão válida (as rotas tentam API key no catch).
export async function ValidateToken(req: Request) {
  const token = req.headers.get("Authorization");
  if (!token) return;

  const session = verifySessionToken(token);
  if (!session) throw new Error("Invalid session token");

  return { valid: true, token: session, message: "Token is valid" };
}

export async function ValidateAPIKey(apiKey: string) {
  try {
    const [firstPart, timestampPart, planStatus] = apiKey.split("/");

    if (!firstPart || !timestampPart || !planStatus) {
      throw new Error("Invalid API key");
    }

    const [userId, emailEncoded] = firstPart.split("-");
    const [customerIdEncoded, expiresAtEncoded] = timestampPart.split("-");

    if (!userId || !emailEncoded || !customerIdEncoded || !expiresAtEncoded) {
      throw new Error("Invalid API key");
    }

    const email = atob(emailEncoded);
    const customerId = atob(customerIdEncoded);
    const expiresAt = new Date(atob(expiresAtEncoded)).getTime();
    const planStatusDecoded = atob(planStatus);

    if (isNaN(expiresAt)) {
      throw new Error("Invalid API key");
    }

    if (Date.now() > expiresAt) {
      throw new Error("API key expired");
    }

    const userData = await prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        email: true,
        stripeCustomerId: true,
        subscriptions: {
          select: {
            status: true,
          },
        },
      },
    });

    if (!userData) {
      throw new Error("User not found");
    }

    if (!userData.stripeCustomerId) {
      throw new Error("Stripe customer ID not found");
    }

    if (!userData.subscriptions) {
      throw new Error("Subscription not found");
    }

    if (!["active", "trialing"].includes(userData.subscriptions.status)) {
      throw new Error("Subscription is not active");
    }

    if (
      userData.subscriptions.status !== planStatusDecoded ||
      userData.email !== email ||
      userData.stripeCustomerId !== customerId
    ) {
      throw new Error("Invalid API Key");
    }

    const checkKey = await prisma.apiKeys.findUnique({
      where: {
        key: apiKey,
        isActive: true,
      },
    });

    if (!checkKey) {
      throw new Error("Invalid API Key");
    }

    if (checkKey.expiresAt && Date.now() > checkKey.expiresAt.getTime()) {
      throw new Error("API key expired");
    }

    return {
      valid: true,
      key: {
        id: userId,
        email: userData.email,
        customerId: userData.stripeCustomerId,
      },
    };
  } catch (err) {
    return {
      valid: false,
      reason: (err as Error).message,
    };
  }
}

export function checkIfIsAPIKey(token: string) {
    const pattern = /^[a-z][a-z0-9]{22,24}-[A-Za-z0-9+\]+\/[A-Za-z0-9+\]+-[A-Za-z0-9+\]+\/[A-Za-z0-9+\]+\/[A-Za-z0-9+\/=]+$/;
    const regex = new RegExp(pattern);

    if (!regex.test(token)) {
        return false;
    }

    return true;
}