/* eslint-disable @next/next/no-img-element */
"use client";

import { usePlatform } from "@/contexts/PlatformContext";
import { useAuth } from "@/contexts/AuthContext";
import SignInButton from "@/components/SignInButton";
import Dashboard from "@/components/dashboard/Dashboard";
import { useEffect, useState } from "react";

export default function Home() {
    const { platform, togglePlatform } = usePlatform();
    const { isAuthenticated } = useAuth();
    const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            setMousePos({
                x: (e.clientX - window.innerWidth / 2) / window.innerWidth,
                y: (e.clientY - window.innerHeight / 2) / window.innerHeight,
            });
        };

        window.addEventListener("mousemove", handleMouseMove);
        return () => window.removeEventListener("mousemove", handleMouseMove);
    }, []);

    if (isAuthenticated) {
        return <Dashboard />;
    }

    // CINEMATIC DEPTH LANDING PAGE
    return (
        <main className="min-h-screen w-full relative overflow-hidden bg-background text-foreground selection:bg-arcane-green selection:text-black flex flex-col items-center justify-center">

            {/* --- GRAFFITI LAYER (Finger Paint) --- */}
            {/* Added Z-index 5, removed blend mode, set specific opacities for visibility */}
            <div
                className="absolute z-5 w-full h-full pointer-events-none select-none overflow-hidden"
                style={{ transform: `translate(${mousePos.x * -6}px, ${mousePos.y * -6}px)` }}
            >
                <div className="absolute top-[10%] left-[5%] text-arcane-green/40 font-paint text-6xl rotate-[-15deg]">
                    X X
                </div>
                <div className="absolute bottom-[20%] right-[20%] text-white/10 font-paint text-8xl rotate-[10deg] blur-sm">
                    CHAOS
                </div>
                <div className="absolute top-[30%] right-[10%] text-arcane-green/30 font-paint text-4xl rotate-[5deg]">
                    GET JINXED
                </div>
                <div className="absolute bottom-[10%] left-[15%] text-white/5 font-paint text-9xl rotate-[-5deg]">
                    02
                </div>
            </div>

            {/* --- Z-0: BACKGROUND --- */}
            {/* Very slow movement - Background - Scaled up to hide edges */}
            <div
                className="absolute inset-0 z-0 pointer-events-none scale-110"
                style={{ transform: `translate(${mousePos.x * -4}px, ${mousePos.y * -4}px)` }}
            >
                <div className="absolute inset-0 bg-[url('/noise.png')] opacity-15 mix-blend-overlay"></div>
                {/* Vignette */}
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,#000000_100%)] opacity-80"></div>

                {/* Ambient Green Glows - Animated Pulse */}
                <div className="absolute top-[-10%] left-[-10%] w-[800px] h-[800px] bg-arcane-green/5 blur-[150px] rounded-full animate-pulse duration-[8000ms]"></div>
                <div className="absolute bottom-[-10%] right-[-10%] w-[600px] h-[600px] bg-arcane-green/5 blur-[150px] rounded-full animate-pulse duration-[10000ms]"></div>
            </div>

            {/* --- Z-10: TYPOGRAPHY (BEHIND CHARACTER) --- */}
            {/* Slow movement - Farthest Back */}
            <div
                className="absolute z-10 w-full h-full flex flex-col items-center justify-center pointer-events-none select-none"
                style={{ transform: `translate(${mousePos.x * -8}px, ${mousePos.y * -8}px)` }}
            >
                <h1 className="font-display uppercase leading-[0.8] tracking-tighter text-center animate-in fade-in zoom-in-95 duration-[1500ms]">
                    {/* Top Text */}
                    <span className="block text-[20vw] md:text-[25vw] text-transparent stroke-white opacity-10 md:opacity-20 transition-opacity duration-1000"
                        style={{ WebkitTextStroke: "2px rgba(255,255,255,0.2)" }}>
                        VALO
                    </span>
                    {/* Bottom Text - Slightly Offset */}
                    <span className="block text-[20vw] md:text-[25vw] text-white opacity-5 md:opacity-10 blur-sm translate-y-[-20%] transition-opacity duration-1000">
                        INSTANT
                    </span>
                </h1>
            </div>

            {/* --- Z-20: CHARACTER (VIPER) --- */}
            {/* Medium movement - Middle Ground - Scaled up 110% to prevent edges showing */}
            <div
                className="absolute inset-0 z-20 pointer-events-none scale-110"
                style={{ transform: `translate(${mousePos.x * -15}px, ${mousePos.y * -15}px)` }}
            >
                {/* Anchored to top and bottom, fitting full height of screen. Moved further right. */}
                <div className="absolute inset-y-0 right-0 lg:-right-[5%] w-full lg:w-auto h-screen flex items-end justify-center lg:justify-end animate-in slide-in-from-bottom-[5%] duration-[1200ms]">
                    {/* Backlight for separation */}
                    <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[80%] h-[60%] bg-arcane-green/10 blur-[100px] mix-blend-screen animate-pulse"></div>

                    <img
                        src="/hero-viper.PNG"
                        alt="Viper"
                        className="h-full w-auto object-cover lg:object-contain object-center lg:object-right drop-shadow-[0_0_50px_rgba(0,0,0,0.8)]"
                    />
                </div>
            </div>

            {/* --- Z-30: FOREGROUND UI & GRAPHICS --- */}
            {/* Fast/Counter movement - Foreground */}
            <div
                className="absolute inset-0 z-30 pointer-events-none"
                style={{ transform: `translate(${mousePos.x * 4}px, ${mousePos.y * 4}px)` }}
            >

                {/* Header - Fades in from top */}
                <header className="absolute top-0 left-0 w-full p-8 flex justify-between items-center animate-in fade-in slide-in-from-top-4 duration-1000 delay-300">
                    <div className="pointer-events-auto flex items-center gap-2 mix-blend-difference opacity-0">
                        {/* Status removed */}
                    </div>

                    <a
                        href="https://discord.gg/kZQpFK4Z"
                        target="_blank"
                        rel="noreferrer"
                        className="pointer-events-auto group flex items-center gap-2 px-4 py-2 border border-white/10 hover:border-arcane-green bg-black/50 backdrop-blur-md transition-all duration-300"
                    >
                        <span className="text-xs font-mono uppercase text-white group-hover:text-arcane-green">Join Discord</span>
                    </a>
                </header>

                {/* Main Title Overlay (Small, Crisp) - Fades in from left */}
                <div className="absolute bottom-[10%] md:bottom-auto md:top-[20%] left-[5%] md:left-[10%] animate-in fade-in slide-in-from-left-4 duration-1000 delay-500 pointer-events-auto">
                    <div className="space-y-6">
                        <div className="space-y-2">
                            <div className="flex items-center gap-3 mb-2">
                                <div className="w-8 h-[2px] bg-arcane-green"></div>
                                <span className="text-xs font-mono uppercase tracking-widest text-arcane-green">V0.0.1_ALPHA_BUILD</span>
                            </div>
                            <h2 className="text-white font-display text-6xl md:text-8xl tracking-tight leading-none drop-shadow-xl">
                                VALO <span className="text-arcane-green drop-shadow-[0_0_15px_rgba(184,255,1,0.5)]">INSTANT</span>
                            </h2>
                            <p className="text-white/50 font-mono text-sm tracking-widest uppercase max-w-sm pl-1 border-l-2 border-arcane-green/30 pt-1">
                                Next-Gen LFG Protocol <br />
                                Zero Friction // Max Elo
                            </p>
                        </div>

                        {/* CTA Button - Sticking below text */}
                        <div className="group relative w-fit">
                            <div className="absolute -inset-1 bg-gradient-to-r from-val-red to-red-600 opacity-20 group-hover:opacity-40 blur transition duration-500"></div>
                            <SignInButton />
                        </div>
                    </div>
                </div>

                {/* Legal Disclaimer */}
                <div className="absolute bottom-2 w-full text-center pointer-events-auto px-4 z-50">
                    <p className="text-[10px] text-white/20 font-mono max-w-4xl mx-auto uppercase tracking-wide">
                        Valo-instant isn&apos;t endorsed by Riot Games and doesn&apos;t reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
                    </p>
                </div>

                {/* Tactical HUD Elements - Low Opacity */}
                <div className="absolute inset-0 opacity-50">
                    {/* Crosshairs */}
                    <div className="absolute top-1/2 left-8 w-4 h-4 border-l border-t border-white/20"></div>
                    <div className="absolute top-1/2 right-8 w-4 h-4 border-r border-t border-white/20"></div>
                    <div className="absolute bottom-8 left-1/2 w-4 h-4 border-l border-b border-white/20"></div>

                    {/* Vertical Lines */}
                    <div className="absolute top-0 left-[15%] w-[1px] h-full bg-white/5"></div>
                    <div className="absolute top-0 right-[15%] w-[1px] h-full bg-white/5"></div>

                    {/* Coordinates */}
                    <div className="hidden md:block absolute bottom-8 right-8 text-[10px] font-mono text-arcane-green/60 tracking-widest">
                        COORD: {34.0522 + (mousePos.y * 0.01)}° N, {118.2437 + (mousePos.x * 0.01)}° W
                    </div>
                </div>
            </div>

        </main>
    );
}
