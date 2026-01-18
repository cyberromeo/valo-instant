import { ID, Query, Permission, Role } from 'appwrite';
import { databases, APPWRITE_CONFIG } from './appwrite';
import { Lobby } from '@/types/schema';

// Helper to safely parse lobby data from Appwrite
const parseLobbyDocument = (doc: any): Lobby => {
    let slots = doc.slots;
    if (typeof slots === 'string') {
        try {
            slots = JSON.parse(slots);
        } catch (e) {
            console.warn("Failed to parse slots for lobby:", doc.$id, e);
            slots = []; // Fallback
        }
    }

    return {
        ...doc,
        slots: Array.isArray(slots) ? slots : []
    } as Lobby;
};

export const db = {
    createLobby: async (lobbyData: Partial<Lobby>) => {
        try {
            // Validation
            if (!lobbyData.region) throw new Error("Missing Region");
            if (!lobbyData.hostId) throw new Error("Missing Host ID");
            if (!lobbyData.platform) lobbyData.platform = "pc"; // Default

            // Prepare Payload
            const payload = { ...lobbyData };

            // Serialize slots if necessary
            if (payload.slots && Array.isArray(payload.slots)) {
                // @ts-ignore
                payload.slots = JSON.stringify(payload.slots);
            }

            const response = await databases.createDocument(
                APPWRITE_CONFIG.DATABASE_ID,
                APPWRITE_CONFIG.LOBBIES_COLLECTION_ID,
                ID.unique(),
                payload,
                [
                    Permission.read(Role.any()), // Public Read
                    Permission.write(Role.any()), // Public Write
                ]
            );

            return parseLobbyDocument(response);

        } catch (error) {
            console.error('Appwrite Create Error:', error);
            throw error;
        }
    },

    getLobbies: async (mode?: string, region?: string) => {
        try {
            const queries = [
                Query.orderDesc('$createdAt'),
                Query.limit(50)
            ];

            if (mode && mode !== 'all') {
                queries.push(Query.equal('mode', mode));
            }

            // Server-side filtering for Region if indexed
            if (region) {
                queries.push(Query.equal('region', region));
            }

            const response = await databases.listDocuments(
                APPWRITE_CONFIG.DATABASE_ID,
                APPWRITE_CONFIG.LOBBIES_COLLECTION_ID,
                queries
            );

            // Parse all documents
            return response.documents.map(parseLobbyDocument);
        } catch (error) {
            console.error('Appwrite List Error:', error);
            return []; // Return empty on error to prevent crash
        }
    },

    subscribeToLobbies: (callback: (response: any) => void) => {
        return client.subscribe(
            `databases.${APPWRITE_CONFIG.DATABASE_ID}.collections.${APPWRITE_CONFIG.LOBBIES_COLLECTION_ID}.documents`,
            callback
        );
    },

    updateLobby: async (lobbyId: string, data: Partial<Lobby>) => {
        try {
            // Serialize slots if present
            const payload = { ...data };
            if (payload.slots && Array.isArray(payload.slots)) {
                // @ts-ignore
                payload.slots = JSON.stringify(payload.slots);
            }

            const response = await databases.updateDocument(
                APPWRITE_CONFIG.DATABASE_ID,
                APPWRITE_CONFIG.LOBBIES_COLLECTION_ID,
                lobbyId,
                payload
            );
            return parseLobbyDocument(response);
        } catch (error) {
            console.error('Appwrite Update Error:', error);
            throw error;
        }
    },

    deleteLobby: async (lobbyId: string) => {
        try {
            await databases.deleteDocument(
                APPWRITE_CONFIG.DATABASE_ID,
                APPWRITE_CONFIG.LOBBIES_COLLECTION_ID,
                lobbyId
            );
            return true;
        } catch (error) {
            console.error('Appwrite Delete Error:', error);
            throw error;
        }
    }
};

import { client } from './appwrite';
