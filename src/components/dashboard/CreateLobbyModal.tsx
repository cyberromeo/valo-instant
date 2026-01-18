"use client";

import { useState, useEffect } from "react";
import { X, Sword, Zap, Copy, Mic, User as UserIcon, HelpCircle, Shield } from "lucide-react";
import { Lobby, LobbySlot } from "@/types/schema";
import { fetchAgents, getAgentRoles } from "@/lib/agents";
import { Agent, AgentRole } from "@/types/agent";
import { VALORANT_REGIONS } from "@/lib/constants";
import { VALORANT_RANKS } from "@/lib/ranks";
import Image from "next/image";
import { useAuth } from "@/contexts/AuthContext";

interface CreateLobbyModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (lobbyData: Partial<Lobby>) => void;
    defaultRegion?: string;
}

export default function CreateLobbyModal({ isOpen, onClose, onSubmit, defaultRegion }: CreateLobbyModalProps) {
    const { user } = useAuth();
    const [mode, setMode] = useState<"competitive" | "unrated" | "swiftplay">("competitive");

    // Normalize default region to uppercase (e.g. 'ap') -> 'AP' key
    const initialRegionKey = (defaultRegion?.toUpperCase() as keyof typeof VALORANT_REGIONS) || "NA";
    const validRegion = VALORANT_REGIONS[initialRegionKey] ? initialRegionKey : "NA";

    const [region, setRegion] = useState(validRegion);
    const [server, setServer] = useState(VALORANT_REGIONS[validRegion].servers[0]);
    const [partyCode, setPartyCode] = useState("");
    const [minRank, setMinRank] = useState(1);
    const [maxRank, setMaxRank] = useState(25);
    const [micRequired, setMicRequired] = useState(true);

    // Slot Logic
    const [slots, setSlots] = useState<LobbySlot[]>([
        { id: "slot-0", index: 0, status: "filled", applicants: [], restriction: { type: "any" } }, // Host
        { id: "slot-1", index: 1, status: "open", applicants: [], restriction: { type: "any" } },
        { id: "slot-2", index: 2, status: "open", applicants: [], restriction: { type: "any" } },
        { id: "slot-3", index: 3, status: "open", applicants: [], restriction: { type: "any" } },
        { id: "slot-4", index: 4, status: "open", applicants: [], restriction: { type: "any" } },
    ]);

    // Update Host Slot when user data loads
    useEffect(() => {
        if (user?.playerCardUrl) {
            setSlots(prev => {
                const newSlots = [...prev];
                if (newSlots[0]) {
                    newSlots[0] = {
                        ...newSlots[0],
                        userAvatarUrl: user.playerCardUrl
                    };
                }
                return newSlots;
            });
        }
    }, [user]);
    const [activeSlotIndex, setActiveSlotIndex] = useState<number | null>(null);

    // Data
    const [agents, setAgents] = useState<Agent[]>([]);
    const [roles, setRoles] = useState<AgentRole[]>([]);

    useEffect(() => {
        if (isOpen) {
            fetchAgents().then(setAgents);
            getAgentRoles().then(setRoles);
        }
    }, [isOpen]);

    // Sync region with defaultRegion when it changes
    if (defaultRegion && region !== defaultRegion && !isOpen) {
        setRegion(defaultRegion as any);
    }

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        // Validate Party Code: 6 chars, 3 letters, 3 numbers
        const cleanCode = partyCode.trim();
        const letters = cleanCode.replace(/[^a-zA-Z]/g, "").length;
        const numbers = cleanCode.replace(/[^0-9]/g, "").length;

        if (cleanCode.length !== 6 || letters !== 3 || numbers !== 3) {
            alert("Party Code must be 6 characters: 3 letters and 3 numbers (e.g., ABC123).");
            return;
        }

        // Find host's numeric tier from their string rank (e.g. "Diamond 2")
        const hostRankObj = VALORANT_RANKS.find(r => r.name === user?.rank);
        const hostRankTier = hostRankObj ? hostRankObj.tier : 0; // Default Unranked

        onSubmit({
            mode,
            region,
            server,
            partyCode: cleanCode,
            minRank,
            maxRank,
            micRequired,
            memberCount: 1,
            maxMembers: 5,
            slots: slots,
            hostRankTier: hostRankTier
        });
        onClose();
    };

    const updateSlotRestriction = (index: number, restriction: LobbySlot["restriction"]) => {
        setSlots(prev => prev.map(s => s.index === index ? { ...s, restriction } : s));
        setActiveSlotIndex(null);
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div
                className="absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
                onClick={onClose}
            ></div>

            <div className="relative w-full max-w-2xl bg-card border border-white/10 p-1 clip-path-slant-sm animate-in fade-in zoom-in-95 duration-200 shadow-[0_0_50px_rgba(0,0,0,0.5)] max-h-[85vh] overflow-y-auto custom-scrollbar">
                <div className="bg-black/40 p-4 md:p-6 clip-path-slant-sm relative overflow-hidden flex flex-col md:flex-row gap-6">
                    {/* Left Side: Form */}
                    <div className="flex-1 space-y-6">
                        {/* Header */}
                        <div className="flex items-center justify-between">
                            <h2 className="font-display text-2xl text-white tracking-widest flex items-center gap-2">
                                <span className="text-primary">+</span> CREATE SQUAD
                            </h2>
                        </div>

                        <form onSubmit={handleSubmit} className="space-y-6">
                            {/* Game Mode Selection */}
                            <div className="space-y-2">
                                <label className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">Operation Type</label>
                                <div className="grid grid-cols-3 gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setMode("competitive")}
                                        className={`flex flex-col items-center justify-center p-3 border transition-all duration-300 clip-path-slant-sm relative group overflow-hidden ${mode === "competitive"
                                            ? "bg-primary/20 border-primary text-white shadow-[0_0_15px_rgba(184,255,1,0.2)]"
                                            : "bg-white/5 border-white/10 text-muted-foreground hover:bg-white/10"
                                            }`}
                                    >
                                        <div className={`absolute inset-0 bg-primary/10 translate-y-full transition-transform duration-300 ${mode === "competitive" ? "translate-y-0" : "group-hover:translate-y-0"}`}></div>
                                        <Sword className={`w-5 h-5 mb-1 relative z-10 ${mode === "competitive" ? "text-primary" : ""}`} />
                                        <span className="text-[10px] uppercase font-bold tracking-wide relative z-10">Comp</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setMode("unrated")}
                                        className={`flex flex-col items-center justify-center p-3 border transition-all duration-300 clip-path-slant-sm relative group overflow-hidden ${mode === "unrated"
                                            ? "bg-primary/20 border-primary text-white shadow-[0_0_15px_rgba(184,255,1,0.2)]"
                                            : "bg-white/5 border-white/10 text-muted-foreground hover:bg-white/10"
                                            }`}
                                    >
                                        <div className={`absolute inset-0 bg-primary/10 translate-y-full transition-transform duration-300 ${mode === "unrated" ? "translate-y-0" : "group-hover:translate-y-0"}`}></div>
                                        <Zap className={`w-5 h-5 mb-1 relative z-10 ${mode === "unrated" ? "text-primary" : ""}`} />
                                        <span className="text-[10px] uppercase font-bold tracking-wide relative z-10">Unrated</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setMode("swiftplay")}
                                        className={`flex flex-col items-center justify-center p-3 border transition-all duration-300 clip-path-slant-sm relative group overflow-hidden ${mode === "swiftplay"
                                            ? "bg-primary/20 border-primary text-white shadow-[0_0_15px_rgba(184,255,1,0.2)]"
                                            : "bg-white/5 border-white/10 text-muted-foreground hover:bg-white/10"
                                            }`}
                                    >
                                        <div className={`absolute inset-0 bg-primary/10 translate-y-full transition-transform duration-300 ${mode === "swiftplay" ? "translate-y-0" : "group-hover:translate-y-0"}`}></div>
                                        <Copy className={`w-5 h-5 mb-1 relative z-10 ${mode === "swiftplay" ? "text-primary" : ""}`} />
                                        <span className="text-[10px] uppercase font-bold tracking-wide relative z-10">Swift</span>
                                    </button>
                                </div>
                            </div>

                            {/* Region & Server */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                                        Region <span className="bg-white/10 text-white/50 px-1 rounded-[2px] text-[8px]">LOCKED</span>
                                    </label>
                                    <div className="w-full bg-white/5 border border-white/10 text-white/50 text-sm p-3 font-mono uppercase cursor-not-allowed relative overflow-hidden group">
                                        <div className="absolute inset-0 opacity-[0.03] bg-[linear-gradient(45deg,transparent_25%,#fff_25%,#fff_50%,transparent_50%,transparent_75%,#fff_75%,#fff_100%)] bg-[length:10px_10px]"></div>
                                        <span className="relative z-10 flex items-center gap-2">
                                            {region} <span className="text-white/20">{"//"}</span> {VALORANT_REGIONS[region as keyof typeof VALORANT_REGIONS]?.name}
                                        </span>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">Server</label>
                                    <select
                                        value={server}
                                        onChange={(e) => setServer(e.target.value)}
                                        className="w-full bg-black/50 border border-white/10 text-white text-sm p-2 outline-none focus:border-primary transition-colors font-mono"
                                    >
                                        {VALORANT_REGIONS[region as keyof typeof VALORANT_REGIONS]?.servers.map((srv) => (
                                            <option key={srv} value={srv}>{srv}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Party Code Input */}
                            <div className="space-y-2">
                                <label className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                                    Valorant Party Code <span className="text-primary">*</span>
                                </label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                        <Copy className="w-4 h-4 text-white/30" />
                                    </div>
                                    <input
                                        type="text"
                                        placeholder="Paste code here (e.g. VAL143)"
                                        value={partyCode}
                                        onChange={(e) => setPartyCode(e.target.value)}
                                        className="w-full bg-black/50 border border-white/10 text-white text-sm py-2 pl-10 pr-4 outline-none focus:border-primary transition-colors font-mono placeholder:text-white/20"
                                        required
                                    />
                                    <div className="absolute bottom-0 left-0 w-0 h-[1px] bg-primary transition-all duration-300 group-focus-within:w-full"></div>
                                </div>
                            </div>

                            {/* Rank & Mic */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">Min Rank</label>
                                    <div className="relative">
                                        <select
                                            value={minRank}
                                            onChange={(e) => {
                                                const val = Number(e.target.value);
                                                setMinRank(val);
                                                if (val > maxRank) setMaxRank(val);
                                            }}
                                            className="w-full bg-black/50 border border-white/10 text-white text-sm p-2 pl-8 outline-none focus:border-primary transition-colors font-mono appearance-none"
                                        >
                                            {VALORANT_RANKS.map((rank) => (
                                                <option key={rank.tier} value={rank.tier}>{rank.name}</option>
                                            ))}
                                        </select>
                                        <div className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none">
                                            <Image
                                                src={VALORANT_RANKS.find(r => r.tier === minRank)?.icon || ""}
                                                alt="Rank"
                                                width={16}
                                                height={16}
                                                className="object-contain"
                                            />
                                        </div>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground">Max Rank</label>
                                    <div className="relative">
                                        <select
                                            value={maxRank}
                                            onChange={(e) => {
                                                const val = Number(e.target.value);
                                                setMaxRank(val);
                                                if (val < minRank) setMinRank(val);
                                            }}
                                            className="w-full bg-black/50 border border-white/10 text-white text-sm p-2 pl-8 outline-none focus:border-primary transition-colors font-mono appearance-none"
                                        >
                                            {VALORANT_RANKS.map((rank) => (
                                                <option key={rank.tier} value={rank.tier}>{rank.name}</option>
                                            ))}
                                        </select>
                                        <div className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none">
                                            <Image
                                                src={VALORANT_RANKS.find(r => r.tier === maxRank)?.icon || ""}
                                                alt="Rank"
                                                width={16}
                                                height={16}
                                                className="object-contain"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Mic Requirement */}
                            <div
                                onClick={() => setMicRequired(!micRequired)}
                                className={`flex items-center justify-between p-3 border cursor-pointer transition-all duration-300 ${micRequired ? "bg-primary/10 border-primary/50" : "bg-white/5 border-white/10 hover:bg-white/10"
                                    }`}
                            >
                                <div className="flex items-center gap-3">
                                    <div className={`p-2 rounded-full ${micRequired ? "bg-primary text-black" : "bg-white/10 text-muted-foreground"}`}>
                                        <Mic className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <div className="text-sm font-bold text-white uppercase tracking-wide">Comms Required</div>
                                        <div className="text-[10px] text-muted-foreground font-mono">Microphone is mandatory</div>
                                    </div>
                                </div>
                                <div className={`w-3 h-3 rounded-full ${micRequired ? "bg-primary shadow-[0_0_10px_rgba(184,255,1,0.5)]" : "bg-white/10"}`}></div>
                            </div>

                            {/* Actions */}
                            <div className="pt-4 flex items-center gap-4">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="flex-1 py-3 text-sm font-mono uppercase tracking-widest text-muted-foreground hover:text-white transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="flex-[2] bg-primary hover:bg-primary/90 text-black py-3 font-mono uppercase tracking-widest text-sm font-bold clip-path-slant-sm transition-all hover:scale-[1.02] active:scale-[0.98] shadow-[0_0_20px_rgba(184,255,1,0.2)]"
                                >
                                    Confirm Signal
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Right Side: Slot Configuration */}
                    <div className="w-full md:w-64 border-t md:border-t-0 md:border-l border-white/10 pt-6 md:pt-0 md:pl-6 flex flex-col">
                        <h3 className="text-[10px] font-mono uppercase tracking-widest text-muted-foreground mb-4">
                            Squad Composition
                        </h3>

                        <div className="grid grid-cols-5 md:grid-cols-1 gap-2 md:gap-3 flex-1 overflow-y-auto pr-1">
                            {slots.map((slot, i) => (
                                <div
                                    key={slot.id}
                                    onClick={() => i !== 0 && setActiveSlotIndex(i)}
                                    className={`relative aspect-square md:aspect-auto md:h-auto border transition-all duration-200 clip-path-slant-xs flex flex-col md:flex-row items-center justify-center md:justify-start p-1 md:p-3 gap-1 md:gap-3 ${i === 0 ? "border-primary/50 bg-primary/5" :
                                        activeSlotIndex === i ? "border-primary bg-primary/10" : "border-white/10 bg-white/5 hover:bg-white/10 cursor-pointer"
                                        }`}
                                >
                                    {/* Slot Visual */}
                                    <div className={`w-full h-full md:w-10 md:h-10 max-w-[40px] max-h-[40px] rounded-sm flex items-center justify-center border overflow-hidden relative shrink-0 ${slot.restriction?.type === "occupied" ? "bg-white/5 border-white/5" : "bg-black/50 border-white/10"
                                        }`}>
                                        {i === 0 && slot.userAvatarUrl ? (
                                            <Image src={slot.userAvatarUrl} alt="Host" width={40} height={40} className="w-full h-full object-cover" />
                                        ) : i === 0 ? (
                                            <span className="font-bold text-primary text-[10px] md:text-xs">HOST</span>
                                        ) : slot.restriction?.type === "occupied" ? (
                                            <Shield className="w-4 h-4 text-white/20" />
                                        ) : slot.restriction?.iconUrl ? (
                                            <Image src={slot.restriction.iconUrl} alt="Restricted" width={32} height={32} className="w-full h-full object-cover" />
                                        ) : slot.restriction?.type === "role" ? (
                                            <HelpCircle className="w-5 h-5 text-white" />
                                        ) : (
                                            <UserIcon className="w-5 h-5 text-muted-foreground" />
                                        )}
                                    </div>

                                    {/* Text Details (Hidden on Mobile Squares) */}
                                    <div className="hidden md:block flex-1 min-w-0 text-left">
                                        <div className={`text-xs font-bold truncate ${slot.restriction?.type === "occupied" ? "text-white/30" : "text-white"}`}>
                                            {i === 0 ? "You (Leader)" : slot.restriction?.displayName || "Open Slot"}
                                        </div>
                                        <div className="text-[10px] text-muted-foreground uppercase font-mono">
                                            {i === 0 ? "Host" : slot.restriction?.type === "occupied" ? "Reserved" : slot.restriction?.type === "any" ? "Any Agent" : slot.restriction?.type}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Agent/Role Picker Overlay */}
                    {
                        activeSlotIndex !== null && (
                            <div className="absolute inset-0 bg-black/95 z-20 p-6 flex flex-col">
                                <div className="flex items-center justify-between mb-4">
                                    <h3 className="font-display text-lg text-white">Select Requirement</h3>
                                    <button onClick={() => setActiveSlotIndex(null)}><X className="w-5 h-5 text-muted-foreground" /></button>
                                </div>

                                <div className="flex-1 overflow-y-auto space-y-6 scrollbar-hide">
                                    {/* Options */}
                                    <div>
                                        <h4 className="text-[10px] font-mono uppercase text-muted-foreground mb-2">Slot Status</h4>
                                        <div className="grid grid-cols-2 gap-2">
                                            <button
                                                onClick={() => updateSlotRestriction(activeSlotIndex, { type: "any", displayName: "Open Slot" })}
                                                className="p-2 text-left text-xs text-white hover:bg-white/10 border border-white/10 flex items-center gap-2"
                                            >
                                                <UserIcon className="w-4 h-4" />
                                                Open Slot
                                            </button>
                                            <button
                                                onClick={() => updateSlotRestriction(activeSlotIndex, { type: "occupied", displayName: "Occupied", iconUrl: "/icons/lock.svg" })} // Fallback icon handling needed or generic
                                                className="p-2 text-left text-xs text-white/50 hover:text-white hover:bg-white/10 border border-white/10 flex items-center gap-2 bg-white/5"
                                            >
                                                <Shield className="w-4 h-4" />
                                                Occupied
                                            </button>
                                        </div>
                                    </div>

                                    <div>
                                        <h4 className="text-[10px] font-mono uppercase text-muted-foreground mb-2">Roles</h4>
                                        <div className="grid grid-cols-2 gap-2">
                                            {roles.map(role => (
                                                <button
                                                    key={role.uuid}
                                                    onClick={() => updateSlotRestriction(activeSlotIndex, {
                                                        type: "role",
                                                        value: role.displayName,
                                                        displayName: role.displayName,
                                                        iconUrl: role.displayIcon
                                                    })}
                                                    className="p-2 border border-white/10 hover:border-primary/50 hover:bg-white/5 flex items-center gap-2"
                                                >
                                                    <Image src={role.displayIcon} alt={role.displayName} width={20} height={20} className="w-5 h-5" />
                                                    <span className="text-xs text-white">{role.displayName}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <h4 className="text-[10px] font-mono uppercase text-muted-foreground mb-2">Specific Agent</h4>
                                        <div className="grid grid-cols-4 gap-2">
                                            {agents.map(agent => (
                                                <button
                                                    key={agent.uuid}
                                                    onClick={() => updateSlotRestriction(activeSlotIndex, {
                                                        type: "agent",
                                                        value: agent.uuid,
                                                        displayName: agent.displayName,
                                                        iconUrl: agent.displayIcon
                                                    })}
                                                    className="aspect-square border border-white/10 hover:border-primary/50 hover:bg-white/5 flex flex-col items-center justify-center p-1 gap-1"
                                                >
                                                    <Image src={agent.displayIcon} alt={agent.displayName} width={32} height={32} className="w-8 h-8 rounded-full" />
                                                    <span className="text-[8px] text-white truncate max-w-full">{agent.displayName}</span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )
                    }
                </div >
            </div >
        </div >
    );
}
