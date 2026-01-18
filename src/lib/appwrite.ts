import { Client, Account, Databases } from 'appwrite';

export const client = new Client();

client
    .setEndpoint(process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || 'https://cloud.appwrite.io/v1')
    .setProject(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || '');

export const account = new Account(client);
export const databases = new Databases(client);

export const APPWRITE_CONFIG = {
    DATABASE_ID: process.env.NEXT_PUBLIC_APPWRITE_DATABASE_ID || '',
    LOBBIES_COLLECTION_ID: process.env.NEXT_PUBLIC_APPWRITE_COLLECTION_LOBBIES_ID || '',
};

export const ensureAnonymousSession = async () => {
    try {
        await account.getSession('current');
    } catch {
        try {
            await account.createAnonymousSession();
        } catch (e) {
            console.error('Failed to create anonymous session', e);
        }
    }
};
