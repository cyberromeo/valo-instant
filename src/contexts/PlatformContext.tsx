"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type Platform = "pc" | "console";

interface PlatformContextType {
    platform: Platform;
    togglePlatform: () => void;
    setPlatform: (platform: Platform) => void;
}

const PlatformContext = createContext<PlatformContextType | undefined>(undefined);

export function PlatformProvider({ children }: { children: React.ReactNode }) {
    // Default to PC, or strictly siloed? We start with a default.
    // In a real app, we might check localStorage synchronously or during hydration to avoid flash.
    const [platform, setPlatformState] = useState<Platform>("pc");
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
        // Load persisted preference
        const stored = localStorage.getItem("valo-platform") as Platform;
        if (stored && (stored === "pc" || stored === "console")) {
            setPlatformState(stored);
        }
    }, []);

    useEffect(() => {
        if (!isMounted) return;

        // Persist to storage
        localStorage.setItem("valo-platform", platform);

        // Apply Global Theme context via data attribute
        // This drives the Dynamic Neo-Brutalism CSS variables
        document.documentElement.setAttribute("data-platform", platform);

    }, [platform, isMounted]);

    const togglePlatform = () => {
        // Toggle disabled - Console feature removed
        setPlatformState("pc");
    };

    const setPlatform = (p: Platform) => {
        setPlatformState(p);
    };

    // Prevent rendering children until mounted to ensure correct theme is applied?
    // Or just render with default to avoid layout shift. 
    // For 'Instant' app, rendering immediately is better.

    return (
        <PlatformContext.Provider value={{ platform, togglePlatform, setPlatform }}>
            {children}
        </PlatformContext.Provider>
    );
}

export function usePlatform() {
    const context = useContext(PlatformContext);
    if (context === undefined) {
        throw new Error("usePlatform must be used within a PlatformProvider");
    }
    return context;
}
