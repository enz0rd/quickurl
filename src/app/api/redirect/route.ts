import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { blockUnsafeLink, consumeUse, recordAccess } from "@/lib/redirect";

export async function POST(req: Request) {
  const slug = new URL(req.url).searchParams.get("slug");

  if (!slug) {
    return NextResponse.json({ error: "Missing slug" }, { status: 400 });
  }

  // impede que um só cliente infle as métricas ou esgote o limite de usos; sem Redis, o link segue funcionando
  const limited = await rateLimit([{ key: `redirect:${clientIp(req)}:${slug}`, max: 10, windowSeconds: 60 }]).catch(() => null);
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

  const blocked = await blockUnsafeLink(link);
  if (blocked) return blocked;

  // Check if the URL has reached its usage limit (0 is unlimited)
  if (link.uses > 0 && link.uses <= link.timesUsed) {
    return NextResponse.json({ error: "Link has reached its usage limit" }, { status: 403 });
  }

  if (link.password !== null) {
    // If the URL has a password, return that information
    return NextResponse.json({ hasPassword: true }, { status: 200 });
  }

  if (!(await consumeUse(link))) {
    return NextResponse.json({ error: "Link has reached its usage limit" }, { status: 403 });
  }

  recordAccess(req, link);

  return NextResponse.json({ urlToRedirect: link.originalUrl }, { status: 200 });
}
