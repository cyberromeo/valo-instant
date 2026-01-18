import { Agent, AgentRole } from "@/types/agent";

const VALORANT_API_BASE = "https://valorant-api.com/v1";

// Cache agents in memory to avoid repeated fetches during a session
let privateAgentsCache: Agent[] | null = null;
let privateRolesCache: AgentRole[] | null = null;
let fetchPromise: Promise<Agent[]> | null = null;

export async function fetchAgents(): Promise<Agent[]> {
    if (privateAgentsCache) {
        return privateAgentsCache;
    }

    if (fetchPromise) {
        return fetchPromise;
    }

    fetchPromise = (async () => {
        try {
            const res = await fetch(`${VALORANT_API_BASE}/agents?isPlayableCharacter=true`);
            if (!res.ok) {
                throw new Error("Failed to fetch agents");
            }
            const data = await res.json();
            // Sort agents alphabetically
            const agents = (data.data as Agent[]).sort((a: Agent, b: Agent) =>
                a.displayName.localeCompare(b.displayName)
            );

            privateAgentsCache = agents;
            return agents;
        } catch (error) {
            console.error("Error fetching agents:", error);
            return [];
        } finally {
            fetchPromise = null;
        }
    })();

    return fetchPromise;
}

export async function getAgentRoles(): Promise<AgentRole[]> {
    if (privateRolesCache) return privateRolesCache;

    const agents = await fetchAgents();
    const rolesMap = new Map<string, AgentRole>();

    agents.forEach(agent => {
        if (agent.role) {
            // Use display name as key to deduplicate
            if (!rolesMap.has(agent.role.displayName)) {
                rolesMap.set(agent.role.displayName, agent.role);
            }
        }
    });

    const roles = Array.from(rolesMap.values());
    privateRolesCache = roles;
    return roles;
}

export async function getAgentByUuid(uuid: string): Promise<Agent | undefined> {
    const agents = await fetchAgents();
    return agents.find(a => a.uuid === uuid);
}
