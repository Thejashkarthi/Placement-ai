"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/authStore";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PlusCircle, Search, Calendar, Target } from "lucide-react";
import { Input } from "@/components/ui/input";

export default function CompanyDrives() {
    const [drives, setDrives] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const { userId } = useAuthStore();

    useEffect(() => {
        const fetchDrives = async () => {
            try {
                const res = await api.get("/drives/company", { params: { user_id: userId } });
                setDrives(res.data);
            } catch (error) {
                console.error("Failed to load drives:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchDrives();
    }, []);

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-gray-900">Your Drives</h1>
                    <p className="text-gray-500 mt-2">Manage all placement drives posted by your company.</p>
                </div>
                <Link href="/company/drives/new">
                    <Button className="bg-emerald-600 hover:bg-emerald-700 font-semibold gap-2">
                        <PlusCircle className="h-4 w-4" />
                        New Drive
                    </Button>
                </Link>
            </div>

            <div className="flex gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input className="w-full bg-gray-50 border-gray-200 pl-10 text-gray-900" placeholder="Search drives..." />
                </div>
                <Button variant="outline" className="border-gray-200 text-gray-600">
                    Filter
                </Button>
            </div>

            {loading ? (
                <div className="text-gray-500 flex py-10 justify-center">Loading drives...</div>
            ) : drives.length === 0 ? (
                <div className="text-center py-20 border border-zinc-900 rounded-xl bg-gray-50/30">
                    <Target className="h-12 w-12 text-zinc-600 mx-auto mb-4" />
                    <h3 className="text-xl font-medium text-gray-900 mb-2">No Drives Found</h3>
                    <p className="text-gray-500 mb-6">You haven't posted any placement drives yet.</p>
                    <Link href="/company/drives/new">
                        <Button className="bg-emerald-600 hover:bg-emerald-700">Create Your First Drive</Button>
                    </Link>
                </div>
            ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {drives.map((drive) => (
                        <Card key={drive.id} className="bg-gray-50 border-gray-200 hover:border-gray-300 transition-colors">
                            <CardHeader>
                                <div className="flex justify-between items-start mb-2">
                                    <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                                        {drive.status || "Active"}
                                    </Badge>
                                </div>
                                <CardTitle className="text-xl text-gray-900">{drive.title}</CardTitle>
                                <CardDescription className="text-gray-500 mt-1 line-clamp-2">
                                    {drive.job_description}
                                </CardDescription>
                            </CardHeader>
                            <CardFooter className="pt-4 border-t border-gray-200">
                                <Link href={`/company/drives/${drive.id}`} className="w-full">
                                    <Button variant="outline" className="w-full border-gray-300 text-gray-600 hover:bg-gray-100 hover:text-gray-900">
                                        Manage Drive
                                    </Button>
                                </Link>
                            </CardFooter>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    );
}
