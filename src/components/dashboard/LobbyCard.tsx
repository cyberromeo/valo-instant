import { Lobby } from "@/types/schema";
import { Mic, MicOff, Shield, Users, Check, Clock, Trash2 } from "lucide-react";
import Image from "next/image";
import { useState, useEffect } from "react";
import { getRankByTier } from "@/lib/ranks";

interface LobbyCardProps {
    lobby: Partial<Lobby>;
    onDelete?: (id: string) => void;
    isHost?: boolean | string;
}

export default function LobbyCard({ lobby, onDelete, isHost }: LobbyCardProps) {
    const [isCopied, setIsCopied] = useState(false);
    const [timeAgo, setTimeAgo] = useState("Just now");
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        const updateTime = () => {
            if (!lobby.$createdAt) return;
            const diff = Date.now() - new Date(lobby.$createdAt).getTime();
            const mins = Math.floor(diff / 60000);

            if (mins < 1) setTimeAgo("Just now");
            else if (mins < 60) setTimeAgo(`${mins}m ago`);
            else {
                const hours = Math.floor(mins / 60);
                if (hours < 24) setTimeAgo(`${hours}h ago`);
                else setTimeAgo(`${Math.floor(hours / 24)}d ago`);
            }
        };

        updateTime();
        const interval = setInterval(updateTime, 60000); // Update every minute
        return () => clearInterval(interval);
    }, [lobby.$createdAt]);

    const isFull = (lobby.memberCount || 1) >= (lobby.maxMembers || 5);
    // Slots are guaranteed parsed by db.ts or default to []
    const slots = lobby.slots || [];
    // Helper to fill empty slots for visual consistency if slots array is incomplete
    const displaySlots = slots.length > 0 ? slots : Array(5).fill(null).map((_, i) => ({
        id: `empty-${i}`,
        index: i,
        status: i === 0 ? "filled" : "open",
        restriction: { type: "any" },
        applicants: []
    } as any));

    const handleJoin = async () => {
        const joinCode = lobby.partyCode || lobby.hostRiotId;
        if (joinCode) {
            try {
                await navigator.clipboard.writeText(joinCode);
                setIsCopied(true);
                setTimeout(() => setIsCopied(false), 2000);
            } catch (err) {
                console.error("Failed to copy", err);
            }
        }
    };

    const handleDelete = async (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!confirm("Delete this lobby?")) return;
        setIsDeleting(true);
        if (onDelete && lobby.$id) {
            onDelete(lobby.$id);
        }
    };

    return (
        <div className="bg-card/40 backdrop-blur-sm border border-white/5 p-4 hover:border-primary/50 transition-all duration-300 group relative overflow-hidden clip-path-slant-sm flex flex-col h-full">
            {/* Hover Glitch Effect Element */}
            <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

            {/* Corner Accent */}
            <div className="absolute top-0 right-0 w-8 h-8 bg-gradient-to-bl from-white/10 to-transparent opacity-50"></div>

            <div className="flex justify-between items-start mb-3 relative z-10">
                <div className="flex flex-col">
                    <div className="flex items-center gap-2 group-hover:gap-3 transition-all duration-300">
                        {/* Host Rank Icon */}
                        <div className="relative w-6 h-6 transform group-hover:scale-110 transition-transform">
                            <Image
                                src={getRankByTier(lobby.hostRankTier || 0).icon}
                                alt="Rank"
                                width={24}
                                height={24}
                                className="object-contain drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]"
                            />
                        </div>
                        <span className="font-display text-lg tracking-wide uppercase text-foreground group-hover:text-primary transition-colors">
                            {lobby.hostRiotId || "Unknown#0000"}
                        </span>
                    </div>
                    <div className="flex items-center gap-3 mt-1">
                        <span className="text-[10px] font-mono text-primary/80 bg-primary/10 px-1.5 py-0.5 rounded-[2px] tracking-widest border border-primary/20">
                            {lobby.server ? lobby.server.toUpperCase() : lobby.region?.toUpperCase() || "UNKNOWN"}
                        </span>

                        {/* Timer Display */}
                        <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-mono">
                            <Clock className="w-3 h-3" />
                            <span>{timeAgo}</span>
                        </div>
                    </div>
                </div>
                {/* Agent Slots Visualizer */}
                <div className="flex gap-1">
                    {displaySlots.slice(0, 5).map((slot, i) => (
                        <div key={i} className={`w-2 h-2 rounded-full ${slot.status === 'filled' ? 'bg-white' : slot.status === 'locked' ? 'bg-red-500' : 'bg-white/20'}`}></div>
                    ))}
                </div>
            </div>

            {/* Content: Requirements & Slots */}
            <div className="space-y-3 relative z-10 flex-1">
                {/* Slots Grid */}
                <div className="grid grid-cols-5 gap-1 my-2">
                    {displaySlots.map((slot, i) => (
                        <div key={i} className={`aspect-square rounded-sm border border-white/10 bg-black/40 flex items-center justify-center relative overflow-hidden ${slot.status === 'filled' ? 'opacity-100' : ''}`}>
                            {/* Icon Logic */}
                            {slot.userAvatarUrl ? (
                                <Image src={slot.userAvatarUrl} alt="Player" width={48} height={48} className="w-full h-full object-cover" />
                            ) : slot.status === 'filled' ? (
                                <Users className="w-3 h-3 text-white" />
                            ) : slot.restriction?.type === 'agent' && slot.restriction.iconUrl ? (
                                <Image src={slot.restriction.iconUrl} alt="Agent" width={24} height={24} className="w-full h-full object-cover" />
                            ) : slot.restriction?.type === 'role' && slot.restriction.iconUrl ? (
                                <Image src={slot.restriction.iconUrl} alt="Role" width={16} height={16} className="w-4 h-4 opacity-80" />
                            ) : (
                                <span className="text-[10px] text-muted-foreground font-mono">{i + 1}</span>
                            )}

                            {/* Pending Indicator */}
                            {slot.applicants && slot.applicants.length > 0 && slot.status === 'open' && (
                                <div className="absolute top-0 right-0 w-1.5 h-1.5 bg-primary rounded-full animate-pulse shadow-[0_0_4px_rgba(184,255,1,1)]"></div>
                            )}
                        </div>
                    ))}
                </div>

                <div className="flex items-center justify-between">
                    {/* Rank Range */}
                    <div className="flex items-center gap-1.5">
                        <div className="flex items-center -space-x-1">
                            <div className="relative w-5 h-5 group/rank">
                                <Image
                                    src={getRankByTier(lobby.minRank || 0).icon}
                                    alt="Min"
                                    width={20}
                                    height={20}
                                    className="object-contain drop-shadow-[0_0_5px_rgba(0,0,0,0.8)]"
                                />
                            </div>
                            {(lobby.maxRank && lobby.maxRank !== lobby.minRank) && (
                                <>
                                    <span className="text-[8px] text-muted-foreground font-mono px-0.5">-</span>
                                    <div className="relative w-5 h-5 group/rank">
                                        <Image
                                            src={getRankByTier(lobby.maxRank).icon}
                                            alt="Max"
                                            width={20}
                                            height={20}
                                            className="object-contain drop-shadow-[0_0_5px_rgba(0,0,0,0.8)]"
                                        />
                                    </div>
                                </>
                            )}
                        </div>
                        <span className="font-mono uppercase text-[8px] text-muted-foreground">
                            {lobby.minRank === 0 && (!lobby.maxRank || lobby.maxRank === 25) ? "ANY RANK" : ""}
                        </span>
                    </div>

                    {/* Mic */}
                    <div className="flex items-center gap-1.5 text-sm text-gray-300">
                        {lobby.micRequired ? (
                            <Mic className="w-3.5 h-3.5 text-green-400" />
                        ) : (
                            <MicOff className="w-3.5 h-3.5 text-gray-500" />
                        )}
                    </div>
                </div>
            </div>

            {/* Actions */}
            <div className="mt-3 flex gap-2">
                <button
                    onClick={handleJoin}
                    className={`flex-1 font-mono uppercase tracking-widest py-2 text-xs transition-all border clip-path-slant-sm hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2 ${isCopied
                        ? "bg-green-500/20 text-green-400 border-green-500/50"
                        : "bg-white/5 hover:bg-primary hover:text-black text-white border-white/10 hover:border-transparent"
                        }`}
                >
                    {isCopied ? (
                        <>
                            <Check className="w-4 h-4" />
                            <span>COPIED</span>
                        </>
                    ) : (
                        <span>COPY CODE</span>
                    )}
                </button>
                {isHost && (
                    <button
                        onClick={handleDelete}
                        disabled={isDeleting}
                        className="flex-none w-10 bg-red-500/10 border border-red-500/20 hover:bg-red-500 hover:text-white text-red-500 hover:border-red-500 transition-all clip-path-slant-sm flex items-center justify-center group/delete"
                        title="Delete Lobby"
                    >
                        <Trash2 className="w-4 h-4" />
                    </button>
                )}
            </div>
        </div>
    );
}
