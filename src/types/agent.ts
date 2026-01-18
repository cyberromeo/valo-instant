export interface AgentRole {
    uuid: string;
    displayName: string;
    description: string;
    displayIcon: string;
    assetPath: string;
}

export interface AgentAbility {
    slot: "Ability1" | "Ability2" | "Grenade" | "Ultimate" | "Passive";
    displayName: string;
    description: string;
    displayIcon: string;
}

export interface Agent {
    uuid: string;
    displayName: string;
    description: string;
    developerName: string;
    characterTags: string[] | null;
    displayIcon: string;
    displayIconSmall: string;
    bustPortrait: string | null;
    fullPortrait: string | null;
    fullPortraitV2: string | null;
    killfeedPortrait: string;
    background: string | null;
    backgroundGradientColors: string[];
    assetPath: string;
    isFullPortraitRightFacing: boolean;
    isPlayableCharacter: boolean;
    isAvailableForTest: boolean;
    isBaseContent: boolean;
    role: AgentRole | null;
    abilities: AgentAbility[];
    voiceLine: any; // Simplified for now
}
