"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Users, Briefcase, Activity } from "lucide-react";

export default function CompanyDashboard() {
    const [stats, setStats] = useState({ drives: 0, candidates: 0, evaluations: 0 });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                // To be implemented: backend endpoint to fetch stats
                const drivesRes = await api.get("/drives/company");
                setStats({
                    drives: drivesRes.data.length || 0,
                    candidates: 0, // Mock
                    evaluations: 0, // Mock
                });
            } catch (error) {
                console.error("Failed to load dashboard stats", error);
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-gray-900">Company Dashboard</h1>
                <p className="text-gray-500 mt-2">Manage your placement drives and candidate evaluations.</p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
                <Card className="bg-gray-50 border-gray-200">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-gray-500">Total Drives</CardTitle>
                        <Briefcase className="h-4 w-4 text-emerald-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-gray-900">{loading ? "-" : stats.drives}</div>
                    </CardContent>
                </Card>
                <Card className="bg-gray-50 border-gray-200">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-gray-500">Candidates Evaluated</CardTitle>
                        <Users className="h-4 w-4 text-emerald-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-gray-900">{loading ? "-" : stats.candidates}</div>
                    </CardContent>
                </Card>
                <Card className="bg-gray-50 border-gray-200">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium text-gray-500">Active Evaluations</CardTitle>
                        <Activity className="h-4 w-4 text-emerald-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-gray-900">{loading ? "-" : stats.evaluations}</div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
