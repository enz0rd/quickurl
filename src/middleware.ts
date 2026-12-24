// Precisa ficar em src/ (o projeto usa src/app); na raiz o Next não carrega.
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifySessionToken } from '@/lib/session';

// Segunda camada: cada handler continua conferindo dono e plano.
const SESSION_ONLY = [
    /^\/api\/data-analysis/,
    /^\/api\/user\/(?!confirm-new-email)/,
    /^\/api\/subscription\//,
    /^\/api\/auth\/validate/,
    /^\/api\/auth\/2fa\/(deactivate|qrcode)/,
];
const SESSION_OR_API_KEY = [
    /^\/api\/links\//,
    /^\/api\/groups\//,
    /^\/api\/keys\/(?!validate)/,
    /^\/api\/insights/,
];

function isAllowed(request: NextRequest) {
    const { pathname } = request.nextUrl;
    const token = request.headers.get('Authorization');

    if (SESSION_ONLY.some((route) => route.test(pathname))) {
        return Boolean(verifySessionToken(token));
    }
    if (SESSION_OR_API_KEY.some((route) => route.test(pathname))) {
        // API keys contêm "/" (JWT nunca); o handler valida a chave no banco.
        return Boolean(verifySessionToken(token)) || Boolean(token?.includes('/'));
    }
    return true;
}

// Sem 'unsafe-inline' em script-src: URLs javascript: e scripts injetados não executam.
function contentSecurityPolicy(nonce: string) {
    const dev = process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : '';
    return [
        "default-src 'self'",
        `script-src 'self' 'nonce-${nonce}' https://challenges.cloudflare.com${dev}`,
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob: https:",
        "font-src 'self' data:",
        "connect-src 'self' https://raw.githubusercontent.com https://challenges.cloudflare.com",
        "frame-src https://challenges.cloudflare.com",
        "frame-ancestors 'none'",
        "base-uri 'self'",
        "object-src 'none'",
        "form-action 'self'",
    ].join('; ');
}

export function middleware(request: NextRequest) {
    if (request.nextUrl.pathname.startsWith('/api/')) {
        return isAllowed(request)
            ? NextResponse.next()
            : NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
    const csp = contentSecurityPolicy(nonce);

    // o Next lê o nonce da CSP do request e o aplica aos próprios scripts
    const headers = new Headers(request.headers);
    headers.set('Content-Security-Policy', csp);

    const response = NextResponse.next({ request: { headers } });
    response.headers.set('Content-Security-Policy', csp);
    return response;
}

export const config = {
    runtime: 'nodejs',
    matcher: '/((?!_next/static|_next/image|assets/).*)',
};
