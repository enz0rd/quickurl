import { NextResponse } from "next/server";
import { hasActivePlan } from "@/lib/plan";
import { verifySessionToken } from "@/lib/session";

export async function POST(request: Request) {
    const session = verifySessionToken(request.headers.get("Authorization"));
    if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const permissions = (await hasActivePlan(session.id)) ? ['edit', 'data-analysis'] : [];
    return NextResponse.json({ valid: true, permissions }, { status: 200 });
}
