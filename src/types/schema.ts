export type Platform = "pc" | "console";

export interface AppwriteDocument {
    $id: string;
    $createdAt: string;
    $updatedAt: string;
    $permissions: string[];
    $collectionId: string;
    $databaseId: string;
}

/**
 * Represents a VALORANT player.
 * We store minimal personal data, relying on Riot API for live rank data where possible,
 * but caching it here for performance limits.
 */
export interface User extends AppwriteDocument {
    // Identity
    puuid: string; // Unique Riot ID
    gameName: string; // "ValoGod"
    tagLine: string; // "#NA1"
    region: string; // "na", "eu", etc.

    // Profile
    avatarUrl?: string; // From Riot API

    // Cached Rank Data (Separate fields for potential dual-platform players?)
    // Simplification: We might store the rank associated with the platform they last verified on
    // or store complex objects. For MVP, we'll store specific ranks.
    pcRankTier?: number; // 0-27 (Iron 1 to Radiant)
    consoleRankTier?: number;

    lastPlatform: Platform; // The platform they were last active on
}

/**
 * A "Looking For Group" Lobby.
 * Strictly siloed by Platform.
 */
export interface Lobby extends AppwriteDocument {
    // Core filters
    platform: Platform; // CRITICAL: Determines visibility. Unindexed or filtered queries MUST use this.
    region: string; // "na", "eu", "ap"
    server?: string; // e.g. "Mumbai", "Singapore"

    // Host Info
    hostId: string; // references User.$id
    hostRiotId: string; // Cached for display: "Name#Tag"
    hostRankTier: number; // Tier at time of creation (for filtering)

    // Lobby Settings
    mode: "competitive" | "premier" | "swiftplay" | "unrated";
    micRequired: boolean;
    minRank?: number; // Optional restriction
    maxRank?: number; // Optional restriction

    // State
    status: "open" | "full" | "closed";
    memberCount: number; // e.g., 1/5
    maxMembers: number; // Usually 5, but custom games exist

    // Slot System (Replaces simple applicants)
    // Slot 0 is always Host
    slots: LobbySlot[];

    // Optional Party Code for direct joining
    partyCode?: string;
}

export interface LobbySlot {
    id: string; // unique slot ID
    index: number; // 0-4
    status: "open" | "filled" | "locked";
    userId?: string; // filled by user ID
    userRiotId?: string; // cached name
    userAvatarUrl?: string; // cached avatar/card
    userAgentId?: string; // The agent they plan to play (optional)

    // Requirements set by Host
    restriction?: {
        type: "agent" | "role" | "any" | "occupied";
        value?: string; // Agent UUID or Role Name (e.g. "Controller")
        displayName?: string; // Helper for UI (e.g. "Sage", "Duelist")
        iconUrl?: string; // For displaying the requirement icon
    };

    applicants: string[]; // List of user IDs applying for this specific slot
}

// Collections Enum for usage in Appwrite SDK
export enum Collections {
    Users = "users",
    Lobbies = "lobbies"
}
