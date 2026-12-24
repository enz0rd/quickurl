import speakeasy from "speakeasy";
import { decryptSecret } from "@/lib/2fa";
import { claimOnce } from "@/lib/rate-limit";

// Valida o código e marca a janela de tempo como usada: o mesmo código não passa duas vezes.
export async function consumeTotp(userId: string, code: unknown, encryptedSecret: string) {
    if (typeof code !== "string") return false;

    const match = speakeasy.totp.verifyDelta({
        secret: decryptSecret(encryptedSecret),
        encoding: "base32",
        token: code.replace(/\s+/g, ""),
        window: 1,
    });
    if (!match) return false;

    const step = Math.floor(Date.now() / 1000 / 30) + match.delta;
    return claimOnce(`totp:${userId}:${step}`, 120);
}

export function totpRules(userId: string) {
    return [
        { key: `totp:${userId}`, max: 5, windowSeconds: 15 * 60 },
        { key: `totp-day:${userId}`, max: 20, windowSeconds: 24 * 60 * 60 },
    ];
}
