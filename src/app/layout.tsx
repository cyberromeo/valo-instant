import type { Metadata } from "next";
import { Inter, Anton, JetBrains_Mono, Finger_Paint } from "next/font/google";
import "./globals.css";
import { PlatformProvider } from "@/contexts/PlatformContext";
import { AuthProvider } from "@/contexts/AuthContext";

// Font Configuration
const inter = Inter({
    subsets: ["latin"],
    variable: "--font-inter",
    display: "swap",
});

const anton = Anton({
    weight: "400",
    subsets: ["latin"],
    variable: "--font-anton",
    display: "swap",
});

const jetbrains = JetBrains_Mono({
    subsets: ["latin"],
    variable: "--font-jetbrains",
    display: "swap",
});

const fingerPaint = Finger_Paint({
    weight: "400",
    subsets: ["latin"],
    variable: "--font-finger-paint",
    display: "swap",
});

export const metadata: Metadata = {
    title: "Valo-Instant | Dual-Mode LFG",
    description: "The fastest LFG for Valorant.",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" suppressHydrationWarning>
            <body className={`${inter.variable} ${anton.variable} ${jetbrains.variable} ${fingerPaint.variable} font-sans antialiased bg-background text-foreground overflow-x-hidden selection:bg-primary selection:text-black`}>
                <PlatformProvider>
                    <AuthProvider>
                        {children}
                    </AuthProvider>
                </PlatformProvider>
            </body>
        </html>
    );
}
