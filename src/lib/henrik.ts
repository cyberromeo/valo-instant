export const HENRIK_API_BASE = "https://api.henrikdev.xyz/valorant";

export interface HenrikMMRResponse {
    status: number;
    data: {
        currenttier: number;
        currenttierpatched: string; // e.g., "Silver 1"
        images: {
            small: string;
            large: string;
            triangle_down: string;
            triangle_up: string;
        };
        ranking_in_tier: number;
        mmr_change_to_last_game: number;
        elo: number;
        name: string;
        tag: string;
    };
}

export interface HenrikAccountResponse {
    status: number;
    data: {
        puuid: string;
        region: string;
        account_level: number;
        name: string;
        tag: string;
        card: {
            small: string;
            large: string;
            wide: string;
        };
    };
}

// Helper to return headers with API key if available
function getHeaders() {
    const headers: HeadersInit = {
        "User-Agent": "ValoInstant/1.0" // Updated User-Agent
    };
    if (process.env.HENRIK_API_KEY) {
        headers["Authorization"] = process.env.HENRIK_API_KEY;
    }
    return headers;
}

/**
 * Fetches MMR V3 data for a user by name and tag.
 */
export async function getMMR(region: string, name: string, tag: string): Promise<HenrikMMRResponse | null> {
    try {
        const res = await fetch(`${HENRIK_API_BASE}/v3/mmr/${region}/${name}/${tag}`, {
            headers: getHeaders(),
            next: { revalidate: 300 } // Cache for 5 mins
        });

        if (!res.ok) {
            console.error(`Henrik API MMR Fetch Error: ${res.status}`);
            return null;
        }

        return await res.json();
    } catch (error) {
        console.error("Henrik API MMR Fetch Exception:", error);
        return null;
    }
}

/**
 * Fetches Account data (Card, Level, PUUID) by name and tag.
 */
export async function getAccount(name: string, tag: string): Promise<HenrikAccountResponse | null> {
    try {
        const res = await fetch(`${HENRIK_API_BASE}/v1/account/${name}/${tag}`, {
            headers: getHeaders()
        });

        if (!res.ok) {
            console.error(`Henrik API Account Fetch Error: ${res.status}`);
            return null;
        }

        return await res.json();
    } catch (error) {
        console.error("Henrik API Account Fetch Exception:", error);
        return null;
    }
}
