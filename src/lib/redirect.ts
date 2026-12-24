// Regras comuns às duas rotas de redirecionamento.
import { after, NextResponse } from "next/server";
import { isIP } from "net";
import { UAParser } from "ua-parser-js";
import type { ShortUrl } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";
import { isURLMalicious } from "@/lib/safeBrowsing";
import { isHttpUrl } from "@/lib/schema";
import { clientIp } from "@/lib/rate-limit";

const BLOCKED = "The URL to redirect was blocked because of security reasons";

// Devolve a resposta de bloqueio, ou null se o destino pode ser usado.
export async function blockUnsafeLink(link: ShortUrl) {
    // links antigos podem ter outros esquemas gravados
    if (!isHttpUrl(link.originalUrl)) {
        return NextResponse.json({ error: BLOCKED }, { status: 403 });
    }

    const aWeek = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    let isMalicious = link.isMalicious;
    if (!link.isURLChecked || link.urlCheckedAt === null || link.urlCheckedAt < aWeek) {
        try {
            isMalicious = await isURLMalicious(link.originalUrl);
        } catch {
            return NextResponse.json({ error: "Could not verify this link, please try again later" }, { status: 503 });
        }
        await prisma.shortUrl.update({
            where: { id: link.id },
            data: { isURLChecked: true, isMalicious, urlCheckedAt: new Date() },
        });
    }

    return isMalicious ? NextResponse.json({ error: BLOCKED }, { status: 403 }) : null;
}

// Consome um uso de forma atômica (0 = ilimitado). false se o limite acabou.
export async function consumeUse(link: ShortUrl) {
    if (link.uses <= 0) return true;
    const { count } = await prisma.shortUrl.updateMany({
        where: { id: link.id, timesUsed: { lt: link.uses } },
        data: { timesUsed: { increment: 1 } },
    });
    return count > 0;
}

const BROWSERS: Record<string, string> = {
    CHROME: "Chrome", CHROMIUM: "Chrome", FIREFOX: "Firefox",
    SAFARI: "Safari", EDGE: "Edge", OPERA: "Opera",
};
const SYSTEMS: Record<string, string> = {
    LINUX: "Linux", WINDOWS: "Windows", MACOS: "macOS", ANDROID: "Android", IOS: "iOS",
};

async function locate(req: Request) {
    const ip = clientIp(req);
    if (isIP(ip)) {
        try {
            const res = await fetch(`https://get.geojs.io/v1/ip/geo/${ip}.json`, {
                signal: AbortSignal.timeout(2000),
            });
            if (res.ok) {
                const data = await res.json();
                if (data.country) return { country: String(data.country), city: String(data.city || "unknown") };
            }
        } catch {
            // cai nos headers da borda
        }
    }

    const code = req.headers.get("cf-ipcountry") || "";
    const country = /^[A-Z]{2}$/.test(code) && code !== "XX"
        ? new Intl.DisplayNames(["en"], { type: "region" }).of(code)
        : undefined;
    return { country: country || "unknown", city: req.headers.get("cf-ipcity") || "unknown" };
}

// Analytics derivados só do servidor; nada vem do corpo da requisição.
export function recordAccess(req: Request, link: ShortUrl) {
    const ownerId = link.userId;
    if (!ownerId) return;

    const parsed = new UAParser(req.headers.get("user-agent") || "");
    const browser = BROWSERS[(parsed.getBrowser().name || "").toUpperCase()] || "Other";
    const os = SYSTEMS[(parsed.getOS().name || "").toUpperCase()] || "Other";
    const device = ["Windows", "Linux", "macOS"].includes(os) ? "desktop" : "mobile";

    after(async () => {
        try {
            const { country, city } = await locate(req);
            await prisma.dataAnalytics.create({
                data: { shortUrlId: link.id, ownerId, country, city, browser, os, device },
            });
        } catch (error) {
            console.error("Failed to record data analytics:", error);
        }
    });
}
