"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/lib/authStore";
import Link from "next/link";
import { LogOut, Home, Briefcase, PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function CompanyLayout({ children }: { children: React.ReactNode }) {
    const { role, logout, initialize } = useAuthStore();
    const router = useRouter();

    useEffect(() => {
        initialize();
    }, [initialize]);

    useEffect(() => {
        if (role !== "company" && role !== null) {
            router.push("/login");
        }
    }, [role, router]);

    const handleLogout = () => {
        logout();
        router.push("/login");
    };

    return (
        <div className="flex h-screen w-full bg-white">
            <aside className="w-64 border-r border-zinc-900 bg-white/80 p-6 flex flex-col h-full">
                <div className="text-2xl font-bold tracking-tight text-gray-900 mb-10 flex items-center">
                    PlacementAI
                </div>
                <nav className="flex-1 space-y-2">
                    <Link href="/company/dashboard">
                        <Button variant="ghost" className="w-full justify-start gap-3 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100/50">
                            <Home className="h-4 w-4" />
                            Overview
                        </Button>
                    </Link>
                    <Link href="/company/drives">
                        <Button variant="ghost" className="w-full justify-start gap-3 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100/50">
                            <Briefcase className="h-4 w-4" />
                            My Drives
                        </Button>
                    </Link>
                    <Link href="/company/drives/new">
                        <Button variant="ghost" className="w-full justify-start gap-3 rounded-lg text-emerald-500 hover:text-emerald-300 hover:bg-emerald-950/30">
                            <PlusCircle className="h-4 w-4" />
                            New Drive
                        </Button>
                    </Link>
                </nav>
                <div className="mt-auto">
                    <Button variant="outline" className="w-full justify-start gap-3 border-gray-200 text-gray-500 hover:text-gray-900" onClick={handleLogout}>
                        <LogOut className="h-4 w-4" />
                        Sign Out
                    </Button>
                </div>
            </aside>
            <main className="flex-1 overflow-y-auto bg-white p-8">
                <div className="mx-auto max-w-6xl">
                    {children}
                </div>
            </main>
        </div>
    );
}
