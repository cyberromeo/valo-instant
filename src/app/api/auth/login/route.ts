import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAccount, getMMR } from "@/lib/henrik";

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { name, tag } = body;

        if (!name || !tag) {
            return NextResponse.json({ error: "Name and Tag are required" }, { status: 400 });
        }

        // Sanitize / Validate length
        if (name.length > 16 || tag.length > 5) {
            return NextResponse.json({ error: "Invalid Riot ID or Tag format" }, { status: 400 });
        }

        // 0. Environment Check
        if (!process.env.HENRIK_API_KEY) {
            console.error("Missing HENRIK_API_KEY");
            return NextResponse.json({ error: "Server Configuration Error" }, { status: 500 });
        }

        // 1. Verify Account exists & Detect Region
        const accountRes = await getAccount(name, tag);

        if (!accountRes) {
            return NextResponse.json({ error: "Failed to connect to Riot Services" }, { status: 502 });
        }

        if (accountRes.status === 404) {
            return NextResponse.json({ error: `Riot ID "${name}#${tag}" not found. Please verify your spelling.` }, { status: 404 });
        }

        if (accountRes.status === 429) {
            return NextResponse.json({ error: "Rate Limit Exceeded. Please try again in 1 minute." }, { status: 429 });
        }

        if (accountRes.status === 403) {
            return NextResponse.json({ error: "API Key Invalid or Expired" }, { status: 403 });
        }

        if (accountRes.status !== 200) {
            console.error("Account API Error:", accountRes.status, accountRes.data);
            return NextResponse.json({ error: `Riot API Error: ${accountRes.status}` }, { status: accountRes.status || 400 });
        }

        // Auto-detect region
        // Henrik returns 'ap', 'na', 'eu' etc.
        const rawRegion = accountRes.data.region;

        // 2. Fetch MMR (Rank) using detected region
        const mmrRes = await getMMR(rawRegion, name, tag);

        let rankData = "Unranked";
        let rankIcon = "";

        if (mmrRes && mmrRes.data) {
            rankData = mmrRes.data.currenttierpatched;
            rankIcon = mmrRes.data.images.small;
        }

        // 3. Create Session Cookie
        const userSession = {
            riotId: accountRes.data.name,
            tagLine: accountRes.data.tag,
            puuid: accountRes.data.puuid,
            // Store as UPPERCASE to match VALORANT_REGIONS keys (AP, NA, EU)
            region: rawRegion.toUpperCase(),
            rank: rankData,
            rankIconUrl: rankIcon,
            playerCardUrl: accountRes.data.card.small,
            accountLevel: accountRes.data.account_level
        };

        cookies().set("val_auth", JSON.stringify(userSession), {
            httpOnly: false, // Keeping false for client context sync ease in this MVP
            path: "/",
            maxAge: 60 * 60 * 24 * 7 // 1 week
        });

        return NextResponse.json({ success: true, user: userSession });

    } catch (error) {
        console.error("Login Error:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
