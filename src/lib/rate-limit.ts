import { Redis } from '@upstash/redis';
import { NextResponse } from 'next/server';

const redis = Redis.fromEnv();

// SET NX + INCR na mesma transação: atômico e a chave nunca fica sem TTL.
async function hit(key: string, windowSeconds: number) {
    const [, count] = await redis
        .multi()
        .set(key, 0, { ex: windowSeconds, nx: true })
        .incr(key)
        .exec<[unknown, number]>();
    return count;
}

export type Rule = { key: string; max: number; windowSeconds: number };

// Conta uma tentativa em cada regra. Devolve a resposta 429 se alguma estourar, senão null.
export async function rateLimit(rules: Rule[]) {
    for (const { key, max, windowSeconds } of rules) {
        const count = await hit(`limit:${key}`, windowSeconds);
        if (count > max) {
            const ttl = await redis.ttl(`limit:${key}`);
            const retryAfter = ttl > 0 ? ttl : windowSeconds;
            console.warn(`Rate limit exceeded: ${key.split(':')[0]}`);
            return NextResponse.json(
                { error: 'Too many requests, please try again later' },
                { status: 429, headers: { 'Retry-After': String(retryAfter) } }
            );
        }
    }
    return null;
}

export async function clearRateLimit(rules: Rule[]) {
    await redis.del(...rules.map(({ key }) => `limit:${key}`));
}

// true na primeira vez que a chave é vista dentro da janela.
export async function claimOnce(key: string, ttlSeconds: number) {
    return (await redis.set(key, 1, { ex: ttlSeconds, nx: true })) !== null;
}

// Atrás do Cloudflare o IP real vem em cf-connecting-ip.
export function clientIp(req: Request) {
    return (
        req.headers.get('cf-connecting-ip') ||
        req.headers.get('x-real-ip') ||
        req.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
        'unknown'
    );
}

const planLimits = {
    free: 20,
    pro: 200
}

function monthlyKey(userId: string) {
    const now = new Date();
    const yearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    return `rate:${userId}:${yearMonth}`;
}

export const userRateLimit = async (userId: string, plan: 'free' | 'pro') => {
    const key = monthlyKey(userId);
    const max = planLimits[plan] ?? 100;
    const count = await hit(key, 31 * 24 * 60 * 60);

    if (count > max) {
        // tentativas recusadas não consomem a cota (vale se o plano mudar no mês)
        await redis.decr(key);
        return {
            allowed: false,
            remaining: 0,
            limit: max
        }
    }

    return {
        allowed: true,
        remaining: max - count,
        limit: max
    }
}

export const getUserRateLimitInfo = async (userId: string, plan: 'free' | 'pro') => {
    const current = await redis.get<number>(monthlyKey(userId));
    const max = planLimits[plan] ?? 100;

    return {
        remaining: Math.max(0, max - (current ?? 0)),
        limit: max
    }
}
