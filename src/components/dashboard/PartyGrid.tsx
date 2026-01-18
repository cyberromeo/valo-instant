import { Lobby } from "@/types/schema";
import LobbyCard from "./LobbyCard";

interface PartyGridProps {
    title: string;
    lobbies: Partial<Lobby>[];
    icon?: React.ReactNode;
    onDelete?: (id: string) => void;
    currentUserId?: string;
}

export default function PartyGrid({ title, lobbies, icon, onDelete, currentUserId }: PartyGridProps) {
    return (
        <div className="flex flex-col h-full bg-black/40 border border-white/5 p-4 overflow-hidden">
            {/* Header */}
            <div className="flex items-center gap-3 mb-6 border-b border-white/10 pb-4">
                {icon && <div className="text-primary">{icon}</div>}
                <h2 className="font-display text-xl md:text-2xl tracking-widest text-white">
                    {title}
                </h2>
                <div className="ml-auto font-mono text-xs text-muted-foreground bg-white/5 px-2 py-1">
                    {lobbies.length} LIVE
                </div>
            </div>

            {/* Grid Content */}
            <div className="overflow-y-auto pr-2 space-y-4 h-full custom-scrollbar pb-24 md:pb-0">
                {lobbies.length === 0 ? (
                    <div className="h-40 flex items-center justify-center border border-dashed border-white/10 text-muted-foreground font-mono text-sm">
                        NO SIGNALS DETECTED
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                        {lobbies.map((lobby, idx) => (
                            <LobbyCard
                                key={idx}
                                lobby={lobby}
                                onDelete={onDelete}
                                isHost={currentUserId && lobby.hostId === currentUserId}
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
