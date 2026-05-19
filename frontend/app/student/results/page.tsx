"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { ArrowRight, Trophy, AlertTriangle, ShieldCheck } from "lucide-react";
import { clsx } from "clsx";

export default function StudentResultsDashboard() {
    const [results, setResults] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Substitute exact call logic with simulated data stub
        setTimeout(() => {
            setResults([
                { drive: { title: "SDE I", company_name: "Google" }, status: "completed", decision: { verdict: "Strong Hire", result: "pending" }, scores: { aptitude: 85, coding: 92, hr: 80, overall: 87.5 } },
                { drive: { title: "Backend Eng", company_name: "Netflix" }, status: "eliminated", decision: null, scores: { aptitude: 50, coding: 0, hr: 0, overall: 12.5 } }
            ]);
            setLoading(false);
        }, 1000);
    }, []);

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-4xl font-bold tracking-tight mb-2">My Results</h1>
                <p className="text-gray-500">View your performance, AI evaluations, and final decisions across all drives.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {loading ? (
                    <div className="col-span-full py-20 text-center">Fetching evaluations...</div>
                ) : results.length === 0 ? (
                    <div className="col-span-full py-20 text-center text-gray-400">No completed evaluations found.</div>
                ) : (
                    results.map((r, i) => (
                        <Card key={i} className={clsx("border-gray-200 bg-white/50 hover:bg-gray-50 transition-colors flex flex-col h-full", r.decision?.result === "hire" ? "border-emerald-500/30" : "")}>
                            <CardHeader className="pb-4 border-b border-zinc-900">
                                <div className="flex justify-between items-start mb-2">
                                    <Badge variant={r.status === "completed" ? "default" : "destructive"}>
                                        {r.status.toUpperCase()}
                                    </Badge>
                                    {r.decision && r.decision.verdict && (
                                        <Badge variant="outline" className={clsx("bg-white", r.decision.verdict === "Strong Hire" ? "text-emerald-500 border-emerald-500" : "text-yellow-400 border-yellow-500")}>
                                            {r.decision.verdict}
                                        </Badge>
                                    )}
                                </div>
                                <CardTitle className="text-xl">{r.drive.title}</CardTitle>
                                <CardDescription className="text-base text-gray-600 font-medium">{r.drive.company_name}</CardDescription>
                            </CardHeader>
                            <CardContent className="mt-auto pt-6 space-y-4">
                                <div className="flex justify-between items-center p-3 rounded-lg bg-white border border-gray-200">
                                    <span className="text-sm text-gray-500 font-medium">Overall AI Score</span>
                                    <span className={clsx("text-2xl font-bold tracking-tight font-mono", r.scores.overall >= 70 ? "text-emerald-600" : "text-gray-600")}>
                                        {r.scores.overall.toFixed(1)}
                                    </span>
                                </div>

                                {r.decision?.result === "hire" ? (
                                    <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg flex items-center gap-2 text-emerald-500 font-medium">
                                        <Trophy className="w-5 h-5" /> You are selected!
                                    </div>
                                ) : r.decision?.result === "reject" ? (
                                    <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg flex items-center gap-2 text-red-400 font-medium">
                                        <AlertTriangle className="w-5 h-5" /> Better luck next time.
                                    </div>
                                ) : r.status === "completed" ? (
                                    <div className="p-3 bg-[#C2185B]/10 border border-[#C2185B]/30 rounded-lg flex items-center gap-2 text-blue-400 font-medium">
                                        <ShieldCheck className="w-5 h-5" /> Under Company Review
                                    </div>
                                ) : null}
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>
        </div>
    );
}
