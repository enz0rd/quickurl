import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { prisma } from "@/lib/prisma";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { blockUnsafeLink, consumeUse, recordAccess } from "@/lib/redirect";

export async function POST(req: Request) {
    const slug = new URL(req.url).searchParams.get("slug");
    const { password } = await req.json().catch(() => ({}));

    if (!slug) {
        return NextResponse.json({ error: "Missing slug" }, { status: 400 });
    }

    // limita tentativas de adivinhar a senha do link
    const limited = await rateLimit([
        { key: `link-password:${clientIp(req)}:${slug}`, max: 10, windowSeconds: 15 * 60 },
        { key: `link-password-slug:${slug}`, max: 100, windowSeconds: 60 * 60 },
    ]);
    if (limited) return limited;

    const link = await prisma.shortUrl.findFirst({
        where: {
            slug,
            expDate: {
                gte: new Date()
            }
        },
    });

    if (!link) {
        return NextResponse.json({ error: "Slug not found" }, { status: 404 });
    }

    if (typeof password !== "string" || !link.password || !(await bcrypt.compare(password, link.password))) {
        return NextResponse.json({ error: 'Invalid password' }, { status: 401 });
    }

    const blocked = await blockUnsafeLink(link);
    if (blocked) return blocked;

    if (!(await consumeUse(link))) {
        return NextResponse.json({ error: "Link has reached its usage limit" }, { status: 403 });
    }

    recordAccess(req, link);

    return NextResponse.json({ urlToRedirect: link.originalUrl }, { status: 200 });
}
