"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/authStore";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import { Search, MapPin, Banknote, Users } from "lucide-react";

import { clsx } from "clsx";

export default function StudentDrivesPage() {
    const [drives, setDrives] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [registering, setRegistering] = useState<string | null>(null);
    const { userId } = useAuthStore();

    useEffect(() => {
        const fetchDrives = async () => {
            try {
                // Fetch only live drives from the backend
                const res = await api.get("/drives/", { params: { status: "live" } });
                // Backend returns a plain array
                setDrives(Array.isArray(res.data) ? res.data : []);
            } catch (e) {
                console.error(e);
                setDrives([]);
            } finally {
                setLoading(false);
            }
        };
        fetchDrives();
    }, []);

    const handleRegister = async (e: React.MouseEvent, id: string) => {
        e.preventDefault();
        // Fallback to localStorage if store hasn't hydrated yet
        const effectiveUserId = userId || (typeof window !== "undefined" ? localStorage.getItem("userId") : null);
        if (!effectiveUserId) {
            alert("Please log in to register for a drive.");
            window.location.href = "/login";
            return;
        }
        setRegistering(id);
        try {
            await api.post(`/drives/${id}/register`, { student_id: effectiveUserId });
            alert("Successfully registered! Taking you to the drive...");
            window.location.href = `/student/drive/${id}`;
        } catch (e: any) {
            const msg = e.response?.data?.detail || e.response?.data?.message || "Failed to register.";
            if (msg.toLowerCase().includes("already registered")) {
                alert("You are already registered! Taking you to the drive...");
                window.location.href = `/student/drive/${id}`;
            } else {
                alert(msg);
            }
        } finally {
            setRegistering(null);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-4xl font-bold tracking-tight mb-2">Explore Drives</h1>
                    <p className="text-gray-500">Discover and register for active campus placement opportunities.</p>
                </div>

                <div className="relative w-full md:w-72">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                    <Input placeholder="Search job roles or companies..." className="pl-9 bg-gray-50 border-gray-200" />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {loading ? (
                    <div className="col-span-full py-12 text-center text-gray-400">Loading drives...</div>
                ) : drives.length === 0 ? (
                    <div className="col-span-full py-24 text-center">
                        <h3 className="text-xl font-semibold text-gray-500">No active drives available right now.</h3>
                        <p className="text-gray-400 mt-2 text-sm">Check back later for new placement opportunities.</p>
                    </div>
                ) : (
                    drives.map((d: any) => (
                        <Card key={d.id} className="border-gray-200 bg-white/50 hover:bg-gray-50 transition-all flex flex-col h-full overflow-hidden group">
                            <div className="h-2 w-full bg-gradient-to-r from-blue-600 to-indigo-600"></div>
                            <CardHeader>
                                <div className="flex justify-between items-start mb-4">
                                    {d.mode ? (
                                        <Badge variant={d.mode === "strict" ? "destructive" : "secondary"} className={clsx(d.mode === "strict" && "bg-red-500/20 text-red-500 border-red-500/50", d.mode === "open" && "bg-[#C2185B]/20 text-blue-400 border-[#C2185B]/50")}>
                                            {d.mode.toUpperCase()} MODE
                                        </Badge>
                                    ) : (
                                        <Badge className="bg-emerald-500/20 text-emerald-500 border-emerald-500/50">LIVE</Badge>
                                    )}
                                    <span className="text-xs font-semibold text-gray-400 bg-gray-50 px-2 py-1 rounded">
                                        {new Date(d.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                                    </span>
                                </div>
                                <CardTitle className="text-xl group-hover:text-blue-400 transition-colors">{d.title}</CardTitle>
                                <CardDescription className="text-base text-gray-600 font-medium">{d.company_name}</CardDescription>
                            </CardHeader>
                            <CardContent className="mt-auto space-y-4">
                                <div className="grid grid-cols-2 gap-y-3 text-sm text-gray-500">
                                    {d.location && <div className="flex items-center gap-2"><MapPin className="w-4 h-4" /> {d.location}</div>}
                                    {d.stipend && <div className="flex items-center gap-2"><Banknote className="w-4 h-4 text-emerald-600" /> {d.stipend}</div>}
                                    {d.seats && <div className="flex items-center gap-2"><Users className="w-4 h-4" /> {d.seats} seats</div>}
                                    {d.industry && <div className="col-span-2 text-gray-400 text-xs">{d.industry}</div>}
                                </div>
                                <Button
                                    onClick={(e) => handleRegister(e, d.id)}
                                    disabled={registering === d.id}
                                    className="w-full bg-indigo-600 hover:bg-indigo-500 text-gray-900 shadow-lg shadow-indigo-500/20"
                                >
                                    {registering === d.id ? "Registering..." : `Register for ${d.company_name || d.title}`}
                                </Button>
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>
        </div>
    );
}
