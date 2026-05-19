"use client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { FolderGit2, Trophy, Clock, Search, Target } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function StudentDashboardPage() {
    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-4xl font-bold tracking-tight mb-2">Student Dashboard</h1>
                <p className="text-gray-500">Welcome back. Keep preparing and exploring opportunities.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card className="bg-white border-gray-200">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Applied Drives</CardTitle>
                        <FolderGit2 className="h-4 w-4 text-emerald-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">12</div>
                    </CardContent>
                </Card>
                <Card className="bg-white border-gray-200">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Average Round Score</CardTitle>
                        <Target className="h-4 w-4 text-[#C2185B]" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">84%</div>
                        <p className="text-xs text-gray-500">Top 15% percentile</p>
                    </CardContent>
                </Card>
                <Card className="bg-white border-gray-200">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Completed</CardTitle>
                        <Trophy className="h-4 w-4 text-yellow-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">4</div>
                        <p className="text-xs text-gray-500">Pending finalized results</p>
                    </CardContent>
                </Card>
                <Card className="bg-emerald-950/20 border-emerald-500/30">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-emerald-500">Offers Received</CardTitle>
                        <Clock className="h-4 w-4 text-emerald-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-emerald-600">1</div>
                    </CardContent>
                </Card>
            </div>

            <Card className="bg-white border-gray-200 shadow-xl overflow-hidden relative">
                <div className="absolute right-0 top-0 h-full w-1/3 bg-gradient-to-l from-[#C2185B]/10 to-transparent pointer-events-none"></div>
                <CardContent className="p-8 md:p-12 flex flex-col md:flex-row items-center justify-between gap-8 relative z-10">
                    <div className="space-y-4 max-w-xl">
                        <h2 className="text-3xl font-bold tracking-tight">Your Next Opportunity is Waiting</h2>
                        <p className="text-gray-500 text-lg leading-relaxed">
                            Explore drives personalized for you using our AI engine matching your skills with company requirements. Apply to open drives to start the intelligent rounds.
                        </p>
                    </div>
                    <div>
                        <Link href="/student/drives">
                            <Button size="lg" className="h-14 px-8 text-lg font-semibold bg-indigo-600 hover:bg-indigo-500 shadow-lg shadow-indigo-500/20">
                                <Search className="mr-2 h-5 w-5" /> Find Drives
                            </Button>
                        </Link>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
