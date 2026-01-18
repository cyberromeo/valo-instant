import { Shield, Search, Plus, Users, Trash2 } from "lucide-react";

export default function TutorialView() {
    return (
        <div className="flex flex-col h-full bg-black/40 border border-white/5 p-4 overflow-hidden">
            {/* Header */}
            <div className="flex items-center gap-3 mb-6 border-b border-white/10 pb-4 shrink-0">
                <Shield className="text-primary w-6 h-6" />
                <h2 className="font-display text-xl md:text-2xl tracking-widest text-white">
                    QUICK GUIDE
                </h2>
                <div className="ml-auto font-mono text-xs text-muted-foreground bg-white/5 px-2 py-1">
                    PLAYERS MANUAL
                </div>
            </div>

            {/* Scrollable Content */}
            <div className="overflow-y-auto pr-2 space-y-6 h-full custom-scrollbar pb-20">

                {/* Section 1: Intro */}
                <div className="bg-card/40 backdrop-blur-sm border border-white/5 p-6 clip-path-slant-sm relative overflow-hidden group">
                    <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                    <h3 className="font-display text-lg tracking-wider text-primary mb-2 flex items-center gap-2">
                        <span className="text-white/50">01 //</span> WELCOME
                    </h3>
                    <p className="text-sm text-gray-300 leading-relaxed font-mono">
                        Welcome to Valo-Instant! This tool helps you find reliable teammates for Valorant instantly.
                        Skip the solo-queue lottery and team up with verified players who want to win.
                    </p>
                </div>

                {/* Section 2: Find Squads */}
                <div className="bg-card/40 backdrop-blur-sm border border-white/5 p-6 clip-path-slant-sm relative overflow-hidden group">
                    <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                    <h3 className="font-display text-lg tracking-wider text-primary mb-4 flex items-center gap-2">
                        <span className="text-white/50">02 //</span> HOW TO JOIN
                        <Users className="w-4 h-4 text-white/50" />
                    </h3>
                    <p className="text-sm text-gray-300 mb-4 font-mono">
                        Found a lobby you like? Here is how to join in-game:
                    </p>
                    <div className="space-y-4 font-mono text-sm">
                        <div className="flex gap-3">
                            <span className="text-primary font-bold">1.</span>
                            <span className="text-gray-400">Click the <span className="text-white border border-white/20 px-1 text-[10px]">COPY CODE</span> button on any lobby card.</span>
                        </div>
                        <div className="flex gap-3">
                            <span className="text-primary font-bold">2.</span>
                            <span className="text-gray-400">Open Valorant and go to your Party screen.</span>
                        </div>
                        <div className="flex gap-3">
                            <span className="text-primary font-bold">3.</span>
                            <span className="text-gray-400">Paste the code into the &quot;Join Party&quot; box to join automatically.</span>
                        </div>
                    </div>
                </div>

                {/* Section 3: Create Squad */}
                <div className="bg-card/40 backdrop-blur-sm border border-white/5 p-6 clip-path-slant-sm relative overflow-hidden group">
                    <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                    <h3 className="font-display text-lg tracking-wider text-primary mb-4 flex items-center gap-2">
                        <span className="text-white/50">03 //</span> HOW TO HOST
                        <Plus className="w-4 h-4 text-white/50" />
                    </h3>
                    <p className="text-sm text-gray-300 leading-relaxed font-mono mb-4">
                        Want to lead a squad? Click <span className="text-black bg-primary px-1 font-bold">CREATE SQUAD</span> at the top.
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono text-gray-400">
                        <div className="border border-white/10 p-3 bg-black/20">
                            <span className="block text-primary font-bold mb-1">LOG IN REQUIRED</span>
                            You need to sign in with your Riot ID so people know who is hosting.
                        </div>
                        <div className="border border-white/10 p-3 bg-black/20">
                            <span className="block text-primary font-bold mb-1">PARTY OPEN</span>
                            Make sure your Valorant party is set to &quot;Open&quot; so people can join you!
                        </div>
                    </div>
                </div>

                {/* Section 4: Tips */}
                <div className="bg-card/40 backdrop-blur-sm border border-white/5 p-6 clip-path-slant-sm relative overflow-hidden group">
                    <div className="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                    <h3 className="font-display text-lg tracking-wider text-primary mb-4 flex items-center gap-2">
                        <span className="text-white/50">04 //</span> PRO TIPS
                        <Search className="w-4 h-4 text-white/50" />
                    </h3>
                    <ul className="list-disc list-inside text-xs text-gray-400 font-mono space-y-2">
                        <li>Use the <span className="text-white">FILTERS</span> button to find specific Ranks or Regions.</li>
                        <li>Lobbies automatically delete after 1 hour to keep things fresh.</li>
                        <li>As a host, please delete your lobby when you are full!</li>
                    </ul>
                </div>

            </div>
        </div>
    );
}
