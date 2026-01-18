"use client";

import React, { createContext, useContext, useState, ReactNode } from 'react';

interface User {
    riotId: string;
    tagLine: string;
    puuid: string; // Added puuid
    rank: string;
    region: string;
    avatarUrl?: string;
    playerCardUrl?: string;
    rankIconUrl?: string;
}

interface AuthContextType {
    isAuthenticated: boolean;
    user: User | null;
    login: (gameName: string, tagLine: string, region: string) => Promise<{ success: boolean; error?: string }>;
    logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [user, setUser] = useState<User | null>(null);

    // Check for existing session cookie on mount
    React.useEffect(() => {
        const getCookie = (name: string) => {
            const value = `; ${document.cookie}`;
            const parts = value.split(`; ${name}=`);
            if (parts.length === 2) return parts.pop()?.split(';').shift();
        };

        const authCookie = getCookie("val_auth");
        if (authCookie) {
            try {
                const userData = JSON.parse(decodeURIComponent(authCookie));
                if (userData && userData.riotId) {
                    setUser(userData);
                    setIsAuthenticated(true);
                }
            } catch (e) {
                console.error("Failed to parse auth cookie", e);
            }
        }
    }, []);

    const login = async (gameName: string, tagLine: string, region: string): Promise<{ success: boolean; error?: string }> => {
        try {
            const res = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: gameName, tag: tagLine, region: region }),
            });

            const data = await res.json();

            if (!res.ok) {
                const message = data.error || "Login failed";
                console.error("Login Error:", message);
                return { success: false, error: message };
            }

            if (data.success && data.user) {
                setIsAuthenticated(true);
                setUser(data.user);
                return { success: true };
            }

            return { success: false, error: "Invalid response from server" };
        } catch (error) {
            console.error("Login Critical Error:", error);
            return { success: false, error: "Network or Server Error" };
        }
    };

    const logout = () => {
        // Clear cookie
        document.cookie = "val_auth=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;";
        setIsAuthenticated(false);
        setUser(null);
    };

    return (
        <AuthContext.Provider value={{ isAuthenticated, user, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
