"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/lib/authStore";
import Link from "next/link";
import { LogOut, LayoutDashboard, Search, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function StudentLayout({ children }: { children: React.ReactNode }) {
    const { role, logout, initialize } = useAuthStore();
    const router = useRouter();

    useEffect(() => {
        initialize();
    }, [initialize]);

    useEffect(() => {
        if (role !== "student" && role !== null) {
            router.push("/login");
        }
    }, [role, router]);

    const handleLogout = () => {
        logout();
        router.push("/login");
    };

    return (
        <div className="flex min-h-screen w-full bg-white">
            <aside className="w-64 border-r border-zinc-900 bg-white/80 p-6 flex flex-col h-full sticky top-0">
                <div className="text-2xl font-bold tracking-tight text-gray-900 mb-10 flex items-center">
                    PlacementAI
                </div>
                <nav className="flex-1 space-y-2">
                    <Link href="/student/dashboard">
                        <Button variant="ghost" className="w-full justify-start gap-3 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100/50">
                            <LayoutDashboard className="h-4 w-4" />
                            Dashboard
                        </Button>
                    </Link>
                    <Link href="/student/drives">
                        <Button variant="ghost" className="w-full justify-start gap-3 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100/50">
                            <Search className="h-4 w-4" />
                            Explore Drives
                        </Button>
                    </Link>
                    <Link href="/student/results">
                        <Button variant="ghost" className="w-full justify-start gap-3 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100/50">
                            <FileText className="h-4 w-4" />
                            My Results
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
            <main className="flex-1 h-full overflow-y-auto bg-white p-8">
                <div className="mx-auto max-w-6xl">
                    {children}
                </div>
            </main>
        </div>
    );
}
