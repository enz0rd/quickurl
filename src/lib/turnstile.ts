export async function verifyTurnstile(token: unknown) {
    if (typeof token !== 'string' || !token) return false;

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            secret: process.env.NEXT_PUBLIC_CF_SECRET_KEY || '',
            response: token,
        }).toString(),
    });

    return Boolean((await res.json()).success);
}
