import { NextRequest, NextResponse } from "next/server";

// Helper to map Region to Account Cluster (Americas/Europe/Asia)
function getCluster(region: string) {
    const r = region.toLowerCase();
    if (["na", "br", "latam"].includes(r)) return "americas";
    if (["eu"].includes(r)) return "europe";
    if (["ap", "kr"].includes(r)) return "asia";
    return "americas"; // Default
}

// Helper to map Region to Val-Match Shard
function getShard(region: string) {
    const r = region.toLowerCase();
    // 'latam' and 'br' are their own shards in Val-Match? 
    // Usually: na, eu, ap, kr, latam, br
    return r;
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { name, tag, region } = body;

        // Default to 'na' if missing, ensuring lowercase
        const selectedRegion = (region || "na").toLowerCase();

        if (!name || !tag) {
            return NextResponse.json({ error: "Name and Tag are required" }, { status: 400 });
        }

        const API_KEY = process.env.RIOT_API_KEY;
        let puuid = `mock-puuid-${Date.now()}`;
        let gameName = name;
        let tagLine = tag;
        let isVerified = false;

        console.log(`[API] Login Request: ${name}#${tag} | Region: ${selectedRegion}`);

        // 1. Verify Riot Account
        if (API_KEY) {
            try {
                const cluster = getCluster(selectedRegion);
                const accountUrl = `https://${cluster}.api.riotgames.com/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(name)}/${encodeURIComponent(tag)}`;

                console.log(`[API] Fetching Account from ${cluster}...`);
                const accountRes = await fetch(accountUrl, { headers: { "X-Riot-Token": API_KEY.trim() } });

                if (accountRes.ok) {
                    const accountData = await accountRes.json();
                    puuid = accountData.puuid;
                    gameName = accountData.gameName;
                    tagLine = accountData.tagLine;
                    isVerified = true;
                    console.log(`[API] Verified! PUUID: ${puuid.substring(0, 10)}...`);
                } else {
                    console.warn(`[API] Account Fetch Failed: ${accountRes.status} ${await accountRes.text()}`);
                }
            } catch (err) {
                console.error("[API] Account Connection Error:", err);
            }
        }

        const userObj: any = {
            riotId: gameName,
            tagLine: tagLine,
            puuid: puuid,
            rank: "Unranked",
            region: selectedRegion.toUpperCase(),
            avatarUrl: `https://docs.material-tailwind.com/img/face-2.jpg`,
            isVerified: isVerified
        };

        // 2. Fetch Rank & Assets (if Verified)
        if (isVerified && API_KEY) {
            try {
                const shard = getShard(selectedRegion);
                const matchesUrl = `https://${shard}.api.riotgames.com/val/match/v1/matchlists/by-puuid/${puuid}`;

                console.log(`[API] Fetching Matches from ${shard} shard...`);
                const matchesRes = await fetch(matchesUrl, { headers: { "X-Riot-Token": API_KEY } });

                if (matchesRes.ok) {
                    const matchesData = await matchesRes.json();
                    if (matchesData.history && matchesData.history.length > 0) {
                        const lastMatchId = matchesData.history[0].matchId;
                        console.log(`[API] Found Match: ${lastMatchId}. Fetching details...`);

                        // Fetch Detail
                        const matchDetailUrl = `https://${shard}.api.riotgames.com/val/match/v1/matches/${lastMatchId}`;
                        const detailRes = await fetch(matchDetailUrl, { headers: { "X-Riot-Token": API_KEY } });

                        if (detailRes.ok) {
                            const detail = await detailRes.json();
                            const player = detail.players.find((p: any) => p.puuid === puuid);
                            if (player) {
                                // Rank
                                userObj.rank = getRankName(player.competitiveTier);
                                console.log(`[API] Rank: ${userObj.rank}`);

                                // Player Card
                                if (player.playerCard) {
                                    userObj.playerCardUrl = `https://media.valorant-api.com/playercards/${player.playerCard}/smallicon.png`;
                                    userObj.avatarUrl = userObj.playerCardUrl;
                                    console.log(`[API] Card: ${userObj.playerCardUrl}`);
                                }

                                // Rank Icon
                                try {
                                    const tiersRes = await fetch("https://valorant-api.com/v1/competitivetiers");
                                    if (tiersRes.ok) {
                                        const tiersData = await tiersRes.json();
                                        const currentEpisode = tiersData.data[tiersData.data.length - 1];
                                        const tierData = currentEpisode.tiers.find((t: any) => t.tier === player.competitiveTier);
                                        if (tierData?.smallIcon) {
                                            userObj.rankIconUrl = tierData.smallIcon;
                                        }
                                    }
                                } catch (e) { console.error("[API] Icon Fetch Error", e); }
                            }
                        }
                    } else {
                        console.warn("[API] No recent matches found regarding this shard.");
                    }
                } else {
                    console.warn(`[API] Matchlist Fetch Failed: ${matchesRes.status}`);
                }
            } catch (e) {
                console.error("[API] Rank Fetch Error", e);
            }
        }

        return NextResponse.json({
            success: true,
            user: userObj,
            debug: {
                selectedRegion: selectedRegion,
                cluster: getCluster(selectedRegion),
                shard: getShard(selectedRegion),
                puuid: puuid,
                isVerified: isVerified
            }
        });

    } catch (error) {
        console.error("[API] Critical Error:", error);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

function getRankName(tier: number): string {
    const tiers = [
        "Unranked", "Unused 1", "Unused 2",
        "Iron 1", "Iron 2", "Iron 3",
        "Bronze 1", "Bronze 2", "Bronze 3",
        "Silver 1", "Silver 2", "Silver 3",
        "Gold 1", "Gold 2", "Gold 3",
        "Platinum 1", "Platinum 2", "Platinum 3",
        "Diamond 1", "Diamond 2", "Diamond 3",
        "Ascendant 1", "Ascendant 2", "Ascendant 3",
        "Immortal 1", "Immortal 2", "Immortal 3",
        "Radiant"
    ];
    return tiers[tier] || "Unranked";
}
