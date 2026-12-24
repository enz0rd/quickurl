import { timingSafeEqual } from "crypto";

// A Vercel envia "Authorization: Bearer $CRON_SECRET" nos crons. Sem a variável, ninguém passa.
export function isCronRequest(req: Request) {
    const secret = process.env.CRON_SECRET;
    if (!secret) {
        console.error("ALERT - CRON_SECRET is not set, cron jobs are disabled");
        return false;
    }
    const received = Buffer.from(req.headers.get("Authorization") || "");
    const expected = Buffer.from(`Bearer ${secret}`);
    return received.length === expected.length && timingSafeEqual(received, expected);
}
