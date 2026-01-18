/* eslint-disable @next/next/no-img-element */
"use client";

import { useAuth } from "@/contexts/AuthContext";
import { usePlatform } from "@/contexts/PlatformContext";
import { Copy, Plus, Power, Settings, Shield, Sword, Zap, Menu, X, Filter, Mic, BookOpen } from "lucide-react";
import TutorialView from "./TutorialView";
import CreateLobbyModal from "./CreateLobbyModal";
import PartyGrid from "./PartyGrid";
import { Lobby } from "@/types/schema";
import { useState, useEffect } from "react";
import { db } from "@/lib/db"; // Import DB helper
import { VALORANT_REGIONS } from "@/lib/constants";
import { VALORANT_RANKS } from "@/lib/ranks";
import Image from "next/image";
// MOCK DATA GENERATORS (Fallback)
const generateMockLobbies = (mode: string, count: number, region = "US-East"): Partial<Lobby>[] => {
    return Array.from({ length: count }).map((_, i) => ({
        mode: mode as any,
        hostRiotId: `Player${Math.floor(Math.random() * 999)}#NA1`,
        region: region,
        micRequired: Math.random() > 0.5,
        memberCount: Math.floor(Math.random() * 4) + 1,
        maxMembers: 5,
        minRank: Math.floor(Math.random() * 20) + 1,
        hostRankTier: 15, // Mock host rank
        status: 'open'
    }));
};

import { fetchAgents, getAgentRoles } from "@/lib/agents";
import { Agent } from "@/types/agent";

// ... existing imports

export default function Dashboard() {
    const { user, logout } = useAuth();
    const { platform, togglePlatform } = usePlatform();
    const [activeTab, setActiveTab] = useState<'unrated' | 'competitive' | 'swiftplay' | 'tutorial'>('competitive');
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    // Default region logic: User's region or NA. Verify it exists in constants.
    const userRegionKey = (user?.region?.toUpperCase() as keyof typeof VALORANT_REGIONS) || "NA";
    const initialRegion = VALORANT_REGIONS[userRegionKey] ? userRegionKey : "NA";
    const [selectedRegion, setSelectedRegion] = useState(initialRegion);

    // Filters State
    const [showFilters, setShowFilters] = useState(false);
    const [serverFilter, setServerFilter] = useState("");
    const [micFilter, setMicFilter] = useState(false);
    const [rankFilter, setRankFilter] = useState(0);

    // Agent Filter State
    const [agents, setAgents] = useState<Agent[]>([]);
    const [agentFilter, setAgentFilter] = useState("");

    // Fetch Agents
    useEffect(() => {
        const loadAgents = async () => {
            const data = await fetchAgents();
            await getAgentRoles(); // Pre-fetch roles
            setAgents(data.sort((a, b) => a.displayName.localeCompare(b.displayName)));
        };
        loadAgents();
    }, []);

    // Lobbies State
    const [lobbies, setLobbies] = useState<Partial<Lobby>[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // Fetch Agents on Mount
    useEffect(() => {
        const loadAgents = async () => {
            const data = await fetchAgents();
            setAgents(data.sort((a, b) => a.displayName.localeCompare(b.displayName)));
        };
        loadAgents();
    }, []);

    // Fetch Data
    useEffect(() => {
        const initAndFetch = async () => {
            setIsLoading(true);
            try {
                // Ensure we have an Appwrite session (even if just anonymous)
                // This is crucial for 'Role.any()' permissions to work reliably in some configs
                const { ensureAnonymousSession } = await import("@/lib/appwrite");
                await ensureAnonymousSession();

                // Real Fetch
                let data: any[] = [];
                try {
                    if (process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID && !process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID.includes("REPLACE")) {
                        data = await db.getLobbies("all", selectedRegion);
                        console.log(`[Dashboard] Fetched ${data.length} lobbies for ${selectedRegion}`);
                    } else {
                        throw new Error("No API Keys");
                    }
                } catch (e) {
                    console.warn("[Dashboard] DB Fetch Failed, using mocks", e);
                    data = [
                        ...generateMockLobbies('unrated', 4, selectedRegion),
                        ...generateMockLobbies('competitive', 8, selectedRegion),
                        ...generateMockLobbies('swiftplay', 3, selectedRegion)
                    ];
                }

                // Client-side filtering just in case for mocks or mixed data
                data = data.filter(l => l.region?.toUpperCase() === selectedRegion);
                setLobbies(data);
            } catch (error) {
                console.error("Failed to init dashboard", error);
            } finally {
                setIsLoading(false);
            }
        };

        initAndFetch();
    }, [user?.region, activeTab, selectedRegion]); // Re-fetch when region changes

    // Auto-expire lobbies older than 10 minutes
    useEffect(() => {
        const interval = setInterval(() => {
            setLobbies(prev => {
                const now = Date.now();
                const active = prev.filter(lobby => {
                    if (!lobby.$createdAt) return true;
                    const created = new Date(lobby.$createdAt).getTime();
                    const isExpired = (now - created) > (10 * 60 * 1000); // 10 mins

                    if (isExpired && lobby.$id) {
                        // Fire and forget deletion
                        db.deleteLobby(lobby.$id).catch(err => console.error("Auto-delete failed", err));
                        return false;
                    }
                    return true;
                });
                return active;
            });
        }, 10000); // Check every 10 seconds

        return () => clearInterval(interval);
    }, []);

    // Realtime Subscription
    useEffect(() => {
        if (!process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID) return;

        const unsubscribe = db.subscribeToLobbies((response) => {
            console.log("[Realtime] Event Received:", response);
            const eventType = response.events[0]; // e.g., "databases.*.collections.*.documents.*.create"
            const payload = response.payload;

            // Normalize slots if stringified
            if (typeof payload.slots === 'string') {
                try { payload.slots = JSON.parse(payload.slots); } catch (e) { }
            }

            // Region Check (Client-side filter for subscription)
            if (payload.region?.toUpperCase() !== selectedRegion) return;

            if (eventType.includes(".create")) {
                setLobbies(prev => {
                    // Check if we have an optimistic lobby for this host (temp-*)
                    // If so, replace it with the real one. If not, prepend the real one.
                    const existingTempIndex = prev.findIndex(l =>
                        l.$id && l.$id.startsWith('temp-') && l.hostId === payload.hostId
                    );

                    if (existingTempIndex !== -1) {
                        // Replace duplicate/temp
                        const newLobbies = [...prev];
                        newLobbies[existingTempIndex] = payload;
                        return newLobbies;
                    }

                    // Avoid duplicate if real ID already exists (rare edge case)
                    if (prev.find(l => l.$id === payload.$id)) return prev;

                    return [payload, ...prev];
                });
            } else if (eventType.includes(".delete")) {
                setLobbies(prev => prev.filter(l => l.$id !== payload.$id));
            } else if (eventType.includes(".update")) {
                setLobbies(prev => prev.map(l => l.$id === payload.$id ? payload : l));
            }
        });

        return () => {
            unsubscribe(); // unsubscribe is a function returned by client.subscribe
        };
    }, [selectedRegion]);

    // FILTER LOGIC
    const filteredLobbies = lobbies.filter(lobby => {
        // Server Filter
        if (serverFilter && lobby.server !== serverFilter) return false;
        // Mic Filter
        if (micFilter && !lobby.micRequired) return false;
        // Rank Filter
        if (rankFilter > 0 && (lobby.minRank || 0) < rankFilter) return false;

        // Agent Filter
        if (agentFilter) {
            const hasSlot = lobby.slots?.some(slot =>
                slot.status === 'open' &&
                slot.restriction?.type === 'agent' &&
                slot.restriction.value === agentFilter
            );
            if (!hasSlot) return false;
        }

        return true;
    });

    // Derived state for tabs
    const unrankedLobbies = filteredLobbies.filter(l => l.mode === 'unrated');
    const rankedLobbies = filteredLobbies.filter(l => l.mode === 'competitive');
    const swiftplayLobbies = filteredLobbies.filter(l => l.mode === 'swiftplay');

    const handleCreateLobby = async (data: Partial<Lobby>) => {
        // UI Object (Optimistic)
        const newLobby = {
            ...data,
            hostRiotId: `${user?.riotId || 'Unknown'}#${user?.tagLine || '0000'}`,
            memberCount: 1,
            hostId: user?.puuid || 'anonymous',
            hostRankTier: 0,
            // @ts-ignore 
            hostRankDisplay: user?.rank || "Unranked",
            $createdAt: new Date().toISOString(), // Display immediately
            $id: `temp-${Date.now()}`
        };

        // API Object (Clean)
        const { $createdAt, $id, hostRankDisplay, ...dbPayload } = newLobby;

        // Optimistic UI update
        setLobbies(prev => [newLobby, ...prev]);

        // Try persisting
        try {
            if (process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID && !process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID.includes("REPLACE")) {
                // @ts-ignore - DB payload might mismatch slighty with UI types
                await db.createLobby(dbPayload);
            }
        } catch (e) {
            console.error("Create failed", e);
            // Revert optimistic update? For now, we leave it or maybe show error toast
        }

        // Auto-switch tab to the new lobby's mode
        setActiveTab(data.mode as any);
    };

    const handleDeleteLobby = async (id: string) => {
        try {
            await db.deleteLobby(id);
            // Realtime subscription will handle state update, but optimistic removal is nice:
            setLobbies(prev => prev.filter(l => l.$id !== id));
        } catch (e) { console.error("Deletion failed", e); }
    };

    return (
        <div className="flex h-dvh w-full bg-background overflow-hidden relative">
            {/* --- BACKGROUND EFFECTS --- */}
            <div className="absolute inset-0 z-0 pointer-events-none">
                {/* Noise Removed */}
                <div className="absolute top-[-10%] right-[-10%] w-[600px] h-[600px] bg-arcane-green/10 blur-[150px] rounded-full animate-pulse duration-[8000ms]"></div>
                <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-accent/10 blur-[120px] rounded-full"></div>
            </div>

            {/* SIDEBAR NAVIGATION (DESKTOP) */}
            <aside className="hidden md:flex w-64 h-full bg-black/40 backdrop-blur-md border-r border-white/10 flex-col shrink-0 z-50 relative">
                {/* Logo Area */}
                <div className="h-20 flex items-center px-6 border-b border-white/10">
                    <h1 className="font-display text-2xl tracking-widest text-white flex items-center gap-2">
                        <span className="text-3xl text-white/90">VALO</span>
                        <span className="text-primary font-bold">INSTANT</span>
                    </h1>
                </div>

                {/* Navigation Links */}
                <nav className="flex-1 py-8 px-4 space-y-2">
                    <button
                        onClick={() => setActiveTab('competitive')}
                        className={`w-full flex items-center gap-4 px-4 py-3 rounded-none transition-all duration-300 clip-path-slant-sm group ${activeTab === 'competitive'
                            ? 'bg-primary text-black font-bold shadow-[0_0_15px_rgba(184,255,1,0.3)]'
                            : 'text-muted-foreground hover:bg-white/5 hover:text-white'
                            }`}
                    >
                        <Sword className={`w-5 h-5 ${activeTab === 'competitive' ? 'text-black' : 'text-primary'}`} />
                        <span className="font-mono uppercase tracking-wider text-sm">Competitive</span>
                    </button>

                    <button
                        onClick={() => setActiveTab('unrated')}
                        className={`w-full flex items-center gap-4 px-4 py-3 rounded-none transition-all duration-300 clip-path-slant-sm group ${activeTab === 'unrated'
                            ? 'bg-primary text-black font-bold shadow-[0_0_15px_rgba(184,255,1,0.3)]'
                            : 'text-muted-foreground hover:bg-white/5 hover:text-white'
                            }`}
                    >
                        <Zap className={`w-5 h-5 ${activeTab === 'unrated' ? 'text-black' : 'text-primary'}`} />
                        <span className="font-mono uppercase tracking-wider text-sm">Unranked</span>
                    </button>

                    <button
                        onClick={() => setActiveTab('swiftplay')}
                        className={`w-full flex items-center gap-4 px-4 py-3 rounded-none transition-all duration-300 clip-path-slant-sm group ${activeTab === 'swiftplay'
                            ? 'bg-primary text-black font-bold shadow-[0_0_15px_rgba(184,255,1,0.3)]'
                            : 'text-muted-foreground hover:bg-white/5 hover:text-white'
                            }`}
                    >
                        <Copy className={`w-5 h-5 ${activeTab === 'swiftplay' ? 'text-black' : 'text-primary'}`} />
                        <span className="font-mono uppercase tracking-wider text-sm">Swift Play</span>
                    </button>

                    <button
                        onClick={() => setActiveTab('tutorial')}
                        className={`w-full flex items-center gap-4 px-4 py-3 rounded-none transition-all duration-300 clip-path-slant-sm group ${activeTab === 'tutorial'
                            ? 'bg-primary text-black font-bold shadow-[0_0_15px_rgba(184,255,1,0.3)]'
                            : 'text-muted-foreground hover:bg-white/5 hover:text-white'
                            }`}
                    >
                        <BookOpen className={`w-5 h-5 ${activeTab === 'tutorial' ? 'text-black' : 'text-primary'}`} />
                        <span className="font-mono uppercase tracking-wider text-sm">How to Use</span>
                    </button>

                    <div className="pt-8 px-4">
                        <div className="h-[1px] w-full bg-white/10 mb-8"></div>
                        <button className="flex items-center gap-3 text-muted-foreground hover:text-white transition-colors">
                            <Settings className="w-5 h-5" />
                            <span className="font-mono text-xs uppercase tracking-widest">Settings</span>
                        </button>

                        <div className="mt-8 p-3 border border-red-500/20 bg-red-500/5 rounded-sm">
                            <p className="text-[10px] text-red-500 font-mono leading-relaxed opacity-90">
                                <span className="font-bold block mb-1">ALPHA PREVIEW</span>
                                You are testing an early version of Valo-Instant. Features are experimental and may break.
                                <span className="block mt-1 opacity-50">by SRIHARI (developer)</span>
                            </p>
                        </div>
                    </div>
                </nav>

                {/* User Profile Footer */}
                <div className="p-6 border-t border-white/10 bg-black/20">
                    <div className="flex items-center gap-3">
                        {/* Player Card (Small) */}
                        <div className="w-10 h-10 bg-white/5 rounded overflow-hidden border border-white/10 shrink-0 relative">
                            {user?.playerCardUrl ? (
                                <img src={user.playerCardUrl} alt="Card" className="w-full h-full object-cover" />
                            ) : user?.avatarUrl ? (
                                <img src={user.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                            ) : (
                                <div className="w-full h-full bg-gradient-to-br from-gray-800 to-black"></div>
                            )}

                            {/* Rank Icon Overlay */}
                            {user?.rankIconUrl && (
                                <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-black/50 rounded-full p-[2px] border border-white/10">
                                    <img src={user.rankIconUrl} alt="Rank" className="w-full h-full object-contain" />
                                </div>
                            )}
                        </div>

                        <div className="flex-1 overflow-hidden">
                            <div className="flex items-baseline gap-1">
                                <span className="font-display text-sm tracking-wide text-white truncate">{user?.riotId || 'GUEST'}</span>
                                <span className="font-mono text-[10px] text-white/30">#{user?.tagLine}</span>
                            </div>

                            <div className="flex items-center gap-2 mt-1">
                                {/* Region Badge */}
                                <div className="bg-primary/10 border border-primary/20 px-1.5 rounded-[2px]">
                                    <span className="text-[9px] font-mono text-primary font-bold">{user?.region?.toUpperCase() || "NA"}</span>
                                </div>

                                {/* Rank Badge */}
                                {user?.rankIconUrl ? (
                                    <div className="bg-black/40 rounded px-2 py-0.5 border border-white/5 flex items-center gap-2">
                                        <img src={user.rankIconUrl} alt="Rank" className="w-3 h-3 object-contain" />
                                        <span className="font-mono text-[9px] text-white/70 uppercase">{user?.rank}</span>
                                    </div>
                                ) : (
                                    <span className="font-mono text-[10px] text-white/50">{user?.rank}</span>
                                )}
                            </div>
                        </div>
                        <button onClick={logout} className="p-2 text-muted-foreground hover:text-red-500 transition-colors">
                            <Power className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </aside>

            {/* MOBILE FILTER POPUP MODAL */}
            {showFilters && (
                <div className="fixed inset-0 z-[100] md:hidden flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="w-full max-w-sm bg-[#0a0a0a] border border-white/10 p-6 clip-path-slant-sm relative shadow-[0_0_50px_rgba(0,0,0,0.5)]">

                        {/* Header */}
                        <div className="flex items-center justify-between mb-6">
                            <h3 className="font-display text-xl text-white tracking-widest flex items-center gap-2">
                                <Filter className="w-5 h-5 text-primary" />
                                FILTERS
                            </h3>
                            <button
                                onClick={() => setShowFilters(false)}
                                className="text-white/50 hover:text-white transition-colors"
                            >
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        <div className="space-y-6">
                            {/* Server Filter */}
                            <div className="space-y-2">
                                <label className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">Server Region</label>
                                <select
                                    value={serverFilter}
                                    onChange={(e) => setServerFilter(e.target.value)}
                                    className="w-full bg-white/5 border border-white/10 text-white text-sm p-3 outline-none focus:border-primary transition-colors font-mono appearance-none rounded-sm"
                                >
                                    <option value="">Any Server</option>
                                    {VALORANT_REGIONS[selectedRegion as keyof typeof VALORANT_REGIONS]?.servers.map((server) => (
                                        <option key={server} value={server}>{server}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Agent Filter */}
                            <div className="space-y-2">
                                <label className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider">Specific Agent</label>
                                <select
                                    value={agentFilter}
                                    onChange={(e) => setAgentFilter(e.target.value)}
                                    className="w-full bg-white/5 border border-white/10 text-white text-sm p-3 outline-none focus:border-primary transition-colors font-mono appearance-none rounded-sm"
                                >
                                    <option value="">Any Agent</option>
                                    {agents.map((agent) => (
                                        <option key={agent.uuid} value={agent.uuid}>{agent.displayName}</option>
                                    ))}
                                </select>
                            </div>

                            {/* Rank Filter */}
                            <div className="space-y-2">
                                <label className="text-[10px] font-mono text-muted-foreground uppercase tracking-wider flex justify-between">
                                    <span>Min Rank</span>
                                    <div className="flex items-center gap-2">
                                        {rankFilter > 0 && (
                                            <div className="w-4 h-4 relative">
                                                <Image
                                                    src={VALORANT_RANKS.find((r: any) => r.tier === rankFilter)?.icon || ''}
                                                    alt="Rank"
                                                    fill
                                                    className="object-contain"
                                                />
                                            </div>
                                        )}
                                        <span className="text-primary">
                                            {rankFilter === 0 ? "ANY RANK" : VALORANT_RANKS.find((r: any) => r.tier === rankFilter)?.name.toUpperCase()}
                                        </span>
                                    </div>
                                </label>
                                <input
                                    type="range"
                                    min="0"
                                    max="27"
                                    step="1"
                                    value={rankFilter}
                                    onChange={(e) => setRankFilter(Number(e.target.value))}
                                    className="w-full accent-primary h-2 bg-white/10 rounded-lg appearance-none cursor-pointer"
                                />
                                <div className="flex justify-between text-[10px] text-white/30 font-mono">
                                    <span>Iron 1</span>
                                    <span>Radiant</span>
                                </div>
                            </div>
                        </div>

                        {/* Actions */}
                        <button
                            onClick={() => setShowFilters(false)}
                            className="w-full mt-8 bg-primary hover:bg-primary/90 text-black py-3 font-mono uppercase tracking-widest text-sm font-bold clip-path-slant-xs transition-transform active:scale-95"
                        >
                            APPLY FILTERS
                        </button>

                        {(serverFilter || micFilter || rankFilter > 0 || agentFilter) && (
                            <button
                                onClick={() => { setServerFilter(""); setMicFilter(false); setRankFilter(0); setAgentFilter(""); }}
                                className="w-full mt-2 text-[10px] text-white/40 hover:text-white font-mono uppercase tracking-widest py-2"
                            >
                                RESET ALL
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* MAIN CONTENT AREA */}
            <main className="flex-1 p-4 md:p-8 overflow-hidden flex flex-col relative z-10 w-full">
                {/* Desktop Header: Title + Region + Create Button */}
                <div className="hidden md:flex items-center justify-between mb-6 shrink-0 gap-4">
                    <h2 className="font-display text-2xl tracking-widest text-white/50 uppercase min-w-[200px]">
                        {activeTab === 'competitive' ? 'COMPETITIVE // RANKED' : activeTab === 'unrated' ? 'UNRATED // CASUAL' : 'SWIFTPLAY // FAST'}
                    </h2>

                    {/* Region Selector */}
                    <div className="bg-black/40 border border-white/10 rounded-sm p-1 flex items-center">
                        {Object.keys(VALORANT_REGIONS).map((regionKey) => (
                            <button
                                key={regionKey}
                                onClick={() => setSelectedRegion(regionKey as any)}
                                className={`px-3 py-1 text-[10px] font-mono uppercase tracking-wider transition-all rounded-sm ${selectedRegion === regionKey
                                    ? "bg-primary text-black font-bold shadow-[0_0_10px_rgba(184,255,1,0.3)]"
                                    : "text-muted-foreground hover:text-white hover:bg-white/5"
                                    }`}
                            >
                                {regionKey}
                            </button>
                        ))}
                    </div>

                    {/* Actions Group */}
                    <div className="flex items-center gap-2">
                        {/* Filter Button */}
                        <button
                            onClick={() => setShowFilters(!showFilters)}
                            className={`p-2 rounded-sm border transition-all ${showFilters ? 'bg-primary text-black border-primary' : 'border-white/10 text-muted-foreground hover:text-white hover:bg-white/5'}`}
                        >
                            <Filter className="w-5 h-5" />
                        </button>

                        <button
                            onClick={() => setIsCreateModalOpen(true)}
                            className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-black px-6 py-2 font-mono uppercase tracking-widest text-sm font-bold clip-path-slant-sm transition-all hover:scale-105 active:scale-95 shadow-[0_0_15px_rgba(184,255,1,0.3)]"
                        >
                            <Plus className="w-5 h-5" />
                            <span>Create Squad</span>
                        </button>
                    </div>
                </div>

                {/* Filter Bar (Desktop) */}
                {showFilters && (
                    <div className="hidden md:flex items-center gap-6 mb-6 p-4 bg-black/60 backdrop-blur-md border border-white/10 rounded-sm animate-in slide-in-from-top-2 shadow-2xl relative overflow-hidden">
                        {/* Decorative Line */}
                        <div className="absolute top-0 left-0 w-1 h-full bg-primary/50"></div>

                        {/* Server Filter */}
                        <div className="flex flex-col gap-1.5">
                            <label className="text-[10px] font-mono text-white/50 uppercase tracking-wider">Server Region</label>
                            <select
                                value={serverFilter}
                                onChange={(e) => setServerFilter(e.target.value)}
                                className="bg-white/5 border border-white/10 text-white text-xs p-2 rounded-sm outline-none focus:border-primary font-mono min-w-[160px] hover:bg-white/10 transition-colors"
                            >
                                <option value="">ANY SERVER</option>
                                {VALORANT_REGIONS[selectedRegion as keyof typeof VALORANT_REGIONS]?.servers.map((srv) => (
                                    <option key={srv} value={srv}>{srv}</option>
                                ))}
                            </select>
                        </div>

                        {/* Agent Filter */}
                        <div className="flex flex-col gap-1.5">
                            <label className="text-[10px] font-mono text-white/50 uppercase tracking-wider">Required Agent</label>
                            <select
                                value={agentFilter}
                                onChange={(e) => setAgentFilter(e.target.value)}
                                className="bg-white/5 border border-white/10 text-white text-xs p-2 rounded-sm outline-none focus:border-primary font-mono min-w-[160px] hover:bg-white/10 transition-colors"
                            >
                                <option value="">ANY AGENT</option>
                                {agents.map((agent) => (
                                    <option key={agent.uuid} value={agent.uuid}>{agent.displayName}</option>
                                ))}
                            </select>
                        </div>

                        {/* Rank Filter */}
                        <div className="flex flex-col gap-1.5">
                            <label className="text-[10px] font-mono text-white/50 uppercase tracking-wider">Minimum Rank</label>
                            <select
                                value={rankFilter}
                                onChange={(e) => setRankFilter(Number(e.target.value))}
                                className="bg-white/5 border border-white/10 text-white text-xs p-2 rounded-sm outline-none focus:border-primary font-mono min-w-[140px] hover:bg-white/10 transition-colors"
                            >
                                <option value="0">ANY RANK</option>
                                {VALORANT_RANKS.filter((r: any) => r.tier > 0 && r.tier < 28).map((rank: any) => (
                                    <option key={rank.tier} value={rank.tier}>{rank.name}</option>
                                ))}
                            </select>
                        </div>

                        {/* Mic Filter */}
                        <div className="flex flex-col gap-1.5">
                            <label className="text-[10px] font-mono text-white/50 uppercase tracking-wider">Communication</label>
                            <button
                                onClick={() => setMicFilter(!micFilter)}
                                className={`px-4 py-2 text-xs font-mono uppercase border rounded-sm transition-all flex items-center gap-2 ${micFilter
                                    ? 'bg-primary/20 text-primary border-primary font-bold shadow-[0_0_10px_rgba(184,255,1,0.2)]'
                                    : 'bg-transparent border-white/10 text-white/60 hover:bg-white/5'}`}
                            >
                                <div className={`w-1.5 h-1.5 rounded-full ${micFilter ? 'bg-primary animate-pulse' : 'bg-white/30'}`}></div>
                                {micFilter ? "MIC REQUIRED" : "NO PREFERENCE"}
                            </button>
                        </div>

                        {/* Clear Filters */}
                        {(serverFilter || micFilter || rankFilter > 0 || agentFilter) && (
                            <button
                                onClick={() => { setServerFilter(""); setMicFilter(false); setRankFilter(0); setAgentFilter(""); }}
                                className="ml-auto text-[10px] text-red-400/80 hover:text-red-400 font-mono uppercase tracking-widest hover:underline flex items-center gap-1 opacity-70 hover:opacity-100 transition-opacity"
                            >
                                <X className="w-3 h-3" />
                                Clear All
                            </button>
                        )}
                    </div>
                )}

                {/* Mobile Header (Logo) */}
                {/* Mobile Header (Logo + Controls) */}
                <div className="md:hidden flex items-center justify-between mb-4 sticky top-0 z-30 bg-background/95 backdrop-blur rounded p-2 border-b border-white/10">
                    <div className="flex items-center">
                        <button
                            onClick={() => setIsMobileMenuOpen(true)}
                            className="text-white/70 p-1 mr-2"
                        >
                            <Menu className="w-6 h-6" />
                        </button>

                        <h1 className="font-display text-xl tracking-widest text-white flex items-center gap-2">
                            <span className="text-xl text-white/90">VALO</span>
                        </h1>
                    </div>

                    {/* Mobile Controls */}
                    <div className="flex items-center gap-2">
                        {/* User Visuals */}
                        {user && (
                            <div
                                onClick={() => setIsMobileMenuOpen(true)}
                                className="flex items-center gap-2 mr-2 cursor-pointer active:scale-95 transition-transform"
                            >
                                {/* Player Card */}
                                <div className="w-8 h-8 rounded-sm overflow-hidden border border-white/20 relative shadow-sm">
                                    {user.playerCardUrl ? (
                                        <img src={user.playerCardUrl} alt="Card" className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full bg-white/10" />
                                    )}
                                </div>
                                {/* Rank Icon */}
                                {user.rankIconUrl && (
                                    <div className="w-6 h-6">
                                        <img src={user.rankIconUrl} alt="Rank" className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.5)]" />
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Filter Toggle */}
                        <button
                            onClick={() => setShowFilters(!showFilters)}
                            className={`p-2 rounded-sm border transition-colors ${showFilters ? 'bg-primary/20 border-primary text-primary' : 'bg-white/5 border-white/10 text-muted-foreground'}`}
                        >
                            <Filter className="w-4 h-4" />
                        </button>

                        {/* Create Button */}
                        <button
                            onClick={() => setIsCreateModalOpen(true)}
                            className="bg-primary text-black p-1.5 rounded-sm clip-path-slant-sm"
                        >
                            <Plus className="w-4 h-4" />
                        </button>
                    </div>
                </div>

                {/* Single View Content */}
                <div className="h-full w-full relative">
                    {activeTab === 'competitive' && (
                        <PartyGrid
                            title="COMPETITIVE LOBBIES"
                            lobbies={rankedLobbies}
                            icon={<Sword className="w-6 h-6" />}
                            onDelete={handleDeleteLobby}
                            currentUserId={user?.puuid}
                        />
                    )}
                    {activeTab === 'unrated' && (
                        <PartyGrid
                            title="UNRANKED LOBBIES"
                            lobbies={unrankedLobbies}
                            icon={<Zap className="w-6 h-6" />}
                            onDelete={handleDeleteLobby}
                            currentUserId={user?.puuid}
                        />
                    )}
                    {activeTab === 'swiftplay' && (
                        <PartyGrid
                            title="SWIFT PLAY LOBBIES"
                            lobbies={swiftplayLobbies}
                            icon={<Copy className="w-6 h-6" />}
                            onDelete={handleDeleteLobby}
                            currentUserId={user?.puuid}
                        />
                    )}
                    {activeTab === 'tutorial' && (
                        <TutorialView />
                    )}
                </div>
            </main>

            {/* MOBILE BOTTOM NAVIGATION */}
            <div className="md:hidden absolute bottom-0 w-full h-16 bg-card/90 backdrop-blur-md border-t border-white/10 flex items-center justify-around shrink-0 z-50 pb-safe">
                <button
                    onClick={() => setActiveTab('unrated')}
                    className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${activeTab === 'unrated' ? 'text-primary' : 'text-muted-foreground'}`}
                >
                    <Zap className="w-5 h-5" />
                    <span className="text-[10px] font-mono tracking-wider uppercase">Unranked</span>
                </button>

                <button
                    onClick={() => setActiveTab('competitive')}
                    className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${activeTab === 'competitive' ? 'text-primary' : 'text-muted-foreground'}`}
                >
                    <Sword className="w-5 h-5" />
                    <span className="text-[10px] font-mono tracking-wider uppercase">Comp</span>
                </button>

                <button
                    onClick={() => setActiveTab('swiftplay')}
                    className={`flex flex-col items-center justify-center w-full h-full space-y-1 ${activeTab === 'swiftplay' ? 'text-primary' : 'text-muted-foreground'}`}
                >
                    <Copy className="w-5 h-5" />
                    <span className="text-[10px] font-mono tracking-wider uppercase">Swift</span>
                </button>
            </div>

            {/* VERSION TAG */}
            <div className="hidden md:block absolute bottom-4 right-6 z-40 pointer-events-none select-none">
                <span className="text-[10px] font-mono text-white/30 tracking-[0.2em] uppercase">V0.0.1_ALPHA_BUILD</span>
            </div>

            {/* MOBILE MENU OVERLAY */}
            {
                isMobileMenuOpen && (
                    <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-xl flex flex-col p-6 animate-in fade-in slide-in-from-left-10 duration-200">
                        <div className="flex items-center justify-between mb-8">
                            <h2 className="font-display text-2xl text-white tracking-widest">MENU</h2>
                            <button
                                onClick={() => setIsMobileMenuOpen(false)}
                                className="text-white/50 hover:text-white"
                            >
                                <X className="w-8 h-8" />
                            </button>
                        </div>

                        {/* Mobile Profile Section */}
                        <div className="bg-white/5 border border-white/10 rounded-sm p-4 mb-6">
                            <div className="flex items-start gap-4">
                                <div className="w-16 h-16 bg-black/50 border border-white/10 relative shrink-0">
                                    {user?.playerCardUrl ? (
                                        <img src={user.playerCardUrl} alt="Card" className="w-full h-full object-cover" />
                                    ) : (
                                        <div className="w-full h-full bg-gradient-to-br from-gray-800 to-black"></div>
                                    )}
                                    {user?.rankIconUrl && (
                                        <div className="absolute -bottom-2 -right-2 w-8 h-8 bg-black/80 rounded-full p-1 border border-white/10">
                                            <img src={user.rankIconUrl} alt="Rank" className="w-full h-full object-contain" />
                                        </div>
                                    )}
                                </div>

                                <div className="flex-1 min-w-0">
                                    <div className="font-display text-xl text-white truncate">{user?.riotId || 'GUEST'}</div>
                                    <div className="font-mono text-xs text-white/40 mb-2">#{user?.tagLine}</div>

                                    <div className="flex items-center gap-2">
                                        <div className="bg-primary/20 border border-primary/30 px-2 py-0.5 rounded-[2px] inline-block">
                                            <span className="text-[10px] font-mono text-primary font-bold">REGION: {user?.region?.toUpperCase() || "NA"}</span>
                                        </div>
                                        <div className="bg-white/10 border border-white/10 px-2 py-0.5 rounded-[2px] inline-block">
                                            <span className="text-[10px] font-mono text-white/70 uppercase">{user?.rank || "Unranked"}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-4 flex-1">
                            {/* Region Selector (Viewing Only) */}
                            <div className="space-y-2">
                                <label className="text-xs font-mono text-white/30 uppercase tracking-widest">Active Region</label>
                                <div className="grid grid-cols-3 gap-2">
                                    {Object.keys(VALORANT_REGIONS).map((regionKey) => (
                                        <button
                                            key={regionKey}
                                            onClick={() => {
                                                setSelectedRegion(regionKey as any);
                                                setIsMobileMenuOpen(false);
                                            }}
                                            className={`px-3 py-2 text-xs font-mono uppercase tracking-wider transition-all rounded-sm border ${selectedRegion === regionKey
                                                ? "bg-primary text-black border-primary font-bold"
                                                : "text-white/60 border-white/10 hover:bg-white/5"
                                                }`}
                                        >
                                            {regionKey}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="mt-4 p-3 border border-red-500/20 bg-red-500/5 rounded-sm">
                                <p className="text-[10px] text-red-500 font-mono leading-relaxed opacity-90">
                                    <span className="font-bold block mb-1">ALPHA PREVIEW</span>
                                    You are testing an early version of Valo-Instant. Features are experimental and may break.
                                    <span className="block mt-1 opacity-50">by SRIHARI (developer)</span>
                                </p>
                            </div>
                        </div>

                        <div className="pt-4 mt-auto border-t border-white/10 space-y-2">
                            <button
                                onClick={() => {
                                    setActiveTab('tutorial');
                                    setIsMobileMenuOpen(false);
                                }}
                                className={`w-full p-4 border flex items-center justify-center gap-3 ${activeTab === 'tutorial' ? "bg-primary text-black border-primary" : "bg-white/5 border-white/10 text-white"}`}
                            >
                                <BookOpen className="w-5 h-5" />
                                <span className="font-bold font-mono">HOW TO USE</span>
                            </button>

                            <button
                                onClick={logout}
                                className="w-full flex items-center justify-center gap-2 bg-red-500/10 border border-red-500/20 text-red-400 p-4 font-mono uppercase tracking-widest hover:bg-red-500/20 transition-colors mt-auto"
                            >
                                <Power className="w-5 h-5" />
                                <span>Sign Out</span>
                            </button>
                        </div>
                    </div>
                )
            }

            {/* MODALS */}
            <CreateLobbyModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                onSubmit={handleCreateLobby}
                defaultRegion={selectedRegion}
            />
        </div >
    );
}
