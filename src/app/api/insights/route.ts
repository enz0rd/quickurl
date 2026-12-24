import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hasActivePlan } from "@/lib/plan";
import { ValidateAPIKey } from "@/lib/auth";
import { verifySessionToken } from "@/lib/session";
import { getUserRateLimitInfo } from "@/lib/rate-limit";

// this requests gets total links, total clicks and rate limit info for the user, it is used in the dashboard page
export async function GET(request: Request) {
  const authorization = request.headers.get("Authorization");

  if (!authorization) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    let userId = verifySessionToken(authorization)?.id;
    if (!userId) {
      const apiKey = await ValidateAPIKey(authorization);
      userId = apiKey.valid ? apiKey.key!.id : undefined;
    }
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const checkedPlan = await hasActivePlan(userId);

    let totalLinks = 0;
    let totalClicks = 0;

    if (checkedPlan) {
      totalLinks = await prisma.shortUrl.count({
        where: {
          userId,
        },
      });

      totalClicks = await prisma.dataAnalytics.count({
        where: {
          ownerId: userId,
        },
      });
    }

    const rateLimitInfo = await getUserRateLimitInfo(
      userId,
      checkedPlan ? "pro" : "free",
    );

    return NextResponse.json(
        {
            totalLinks,
            totalClicks,
            rateLimit: rateLimitInfo,
            plan: checkedPlan ? "pro" : "free"
        },
        { status: 200 }
    );
  } catch (error) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
