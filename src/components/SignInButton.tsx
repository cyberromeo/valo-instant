"use client";

import { useAuth } from "@/contexts/AuthContext";
import { Loader2 } from "lucide-react";
import { useState } from "react";

export default function SignInButton() {
    const { login } = useAuth();
    const [isLoading, setIsLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [name, setName] = useState("");
    const [tag, setTag] = useState("");
    const [error, setError] = useState("");

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        if (!name || !tag) {
            setError("Please enter name and tag.");
            return;
        }

        setIsLoading(true);
        // Region is now auto-detected by the server
        const result = await login(name, tag, "");
        setIsLoading(false);

        if (!result.success) {
            setError(result.error || "User not found or API error.");
        }
    };

    if (isOpen) {
        return (
            <div className="bg-black/80 border border-white/10 p-6 w-full max-w-sm relative animate-in zoom-in-95 duration-200">
                <button
                    onClick={() => setIsOpen(false)}
                    className="absolute top-2 right-2 text-muted-foreground hover:text-white"
                >
                    ✕
                </button>
                <form onSubmit={handleLogin} className="space-y-4">
                    {/* Region Selector */}
                    {/* Region Selector Removed - Auto-detected */}

                    <div className="space-y-2">
                        <label className="text-xs font-mono uppercase text-muted-foreground">Riot ID</label>
                        <input
                            type="text"
                            placeholder="GameName"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className="w-full bg-white/5 border border-white/10 p-2 text-white placeholder:text-white/20 focus:border-primary outline-none font-display uppercase tracking-wide"
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-xs font-mono uppercase text-muted-foreground">Tagline</label>
                        <div className="flex items-center gap-2">
                            <span className="text-muted-foreground">#</span>
                            <input
                                type="text"
                                placeholder="TAG"
                                value={tag}
                                onChange={(e) => setTag(e.target.value)}
                                className="w-full bg-white/5 border border-white/10 p-2 text-white placeholder:text-white/20 focus:border-primary outline-none font-display uppercase tracking-wide"
                            />
                        </div>
                    </div>

                    {error && <div className="text-red-500 text-xs font-mono">{error}</div>}

                    <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full bg-primary text-black font-bold py-3 uppercase tracking-widest hover:bg-white transition-colors disabled:opacity-50"
                    >
                        {isLoading ? <Loader2 className="w-5 h-5 mx-auto animate-spin" /> : "Connect"}
                    </button>
                </form>
            </div>
        );
    }

    return (
        <button
            onClick={() => setIsOpen(true)}
            className="group relative inline-flex items-center justify-center px-8 py-3 font-mono text-sm tracking-[0.2em] text-white transition-all duration-300 border border-white/20 hover:border-val-red hover:text-val-red hover:bg-val-red/10"
        >
            <span className="relative z-10 uppercase">Connect Identity</span>

            {/* Corner Accents */}
            <div className="absolute top-0 left-0 w-2 h-2 border-t border-l border-white/50 group-hover:border-val-red transition-colors"></div>
            <div className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-white/50 group-hover:border-val-red transition-colors"></div>
        </button>
    );
}
