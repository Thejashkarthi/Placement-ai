"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useParams, useRouter } from "next/navigation";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Rocket, X, ArrowLeft, Clock, BarChart2, Users, CheckCircle2, Circle, Loader2 } from "lucide-react";

const STATUS_STYLES: Record<string, string> = {
    draft: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
    live: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    closed: "bg-zinc-500/10 text-gray-500 border-zinc-500/20",
};

export default function DriveDetails() {
    const params = useParams();
    const router = useRouter();
    const [drive, setDrive] = useState<any>(null);
    const [rounds, setRounds] = useState<any[]>([]);
    const [candidates, setCandidates] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);

    const [decisions, setDecisions] = useState<any[]>([]);

    const fetchDrive = async () => {
        try {
            const driveRes = await api.get(`/drives/${params.id}`);
            const driveData = driveRes.data?.drive ?? driveRes.data;
            setDrive(driveData);
        } catch (error) {
            console.error("Drive fetch error:", error);
        } finally {
            setLoading(false);
        }
        // Fetch candidates
        try {
            const candidatesRes = await api.get(`/drives/${params.id}/students`);
            setCandidates(candidatesRes.data?.registrations || []);
        } catch {
            // Silently ignore if candidates can't be fetched
        }
        // Fetch decisions
        try {
            const decisionsRes = await api.get(`/decisions/drive/${params.id}`);
            setDecisions(decisionsRes.data?.decisions || []);
        } catch {
            // Silently ignore if decisions can't be fetched
        }
    };

    useEffect(() => {
        fetchDrive();
    }, [params.id]);

    const handleLaunch = async () => {
        setActionLoading(true);
        try {
            await api.patch(`/drives/${params.id}/launch`);
            await fetchDrive();
            alert("Drive is now LIVE! Students can see and apply for it.");
        } catch (e) {
            alert("Failed to launch drive.");
        } finally {
            setActionLoading(false);
        }
    };

    const handleClose = async () => {
        if (!confirm("Are you sure you want to close this drive? Students will no longer be able to apply.")) return;
        setActionLoading(true);
        try {
            await api.patch(`/drives/${params.id}/close`);
            await fetchDrive();
        } catch (e) {
            alert("Failed to close drive.");
        } finally {
            setActionLoading(false);
        }
    };

    const handleDecision = async (student_id: string, result: 'hire' | 'reject') => {
        try {
            await api.post(`/decisions`, {
                drive_id: params.id,
                student_id,
                result
            });
            await fetchDrive(); // refresh the decisions mapping
        } catch (e) {
            alert("Failed to submit decision.");
        }
    };

    if (loading) return (
        <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
        </div>
    );
    if (!drive) return <div className="text-gray-500 p-8">Drive not found.</div>;

    const statusStyle = STATUS_STYLES[drive.status] || STATUS_STYLES.draft;

    return (
        <div className="space-y-8 max-w-4xl">
            {/* Header */}
            <div className="flex items-start justify-between gap-4">
                <div className="space-y-2">
                    <Button variant="ghost" size="sm" onClick={() => router.back()} className="text-gray-500 hover:text-gray-900 -ml-2 mb-1">
                        <ArrowLeft className="h-4 w-4 mr-1" /> Back
                    </Button>
                    <h1 className="text-3xl font-bold tracking-tight text-gray-900">{drive.title}</h1>
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold border capitalize ${statusStyle}`}>
                        {drive.status === "live" && <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" />}
                        {drive.status === "draft" && <Circle className="h-3.5 w-3.5 mr-1.5" />}
                        {drive.status || "draft"}
                    </span>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 flex-shrink-0 pt-8">
                    {drive.status === "draft" && (
                        <Button
                            onClick={handleLaunch}
                            disabled={actionLoading}
                            className="bg-emerald-600 hover:bg-emerald-700 text-gray-900 font-semibold px-6"
                        >
                            {actionLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Rocket className="h-4 w-4 mr-2" />}
                            Launch Drive
                        </Button>
                    )}
                    {drive.status === "live" && (
                        <Button
                            onClick={handleClose}
                            disabled={actionLoading}
                            variant="destructive"
                            className="font-semibold px-6"
                        >
                            {actionLoading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <X className="h-4 w-4 mr-2" />}
                            Close Drive
                        </Button>
                    )}
                </div>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-3 gap-4">
                {[
                    { icon: Users, label: "Applicants", value: candidates.length },
                    { icon: BarChart2, label: "Industry", value: drive.industry || "Technology" },
                    { icon: Clock, label: "Created", value: new Date(drive.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) },
                ].map(({ icon: Icon, label, value }) => (
                    <Card key={label} className="bg-gray-50 border-gray-200">
                        <CardContent className="flex items-center gap-3 p-4">
                            <Icon className="h-5 w-5 text-emerald-600 flex-shrink-0" />
                            <div>
                                <p className="text-xs text-gray-400">{label}</p>
                                <p className="text-gray-900 font-semibold text-sm">{value}</p>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Draft Banner */}
            {drive.status === "draft" && (
                <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4 flex items-start gap-3">
                    <Circle className="h-5 w-5 text-yellow-400 mt-0.5 flex-shrink-0" />
                    <div>
                        <p className="text-yellow-400 font-semibold">This drive is in Draft</p>
                        <p className="text-yellow-400/70 text-sm mt-0.5">
                            Students cannot see or apply for this drive yet. Click <strong>Launch Drive</strong> above to make it visible and open for applications.
                        </p>
                    </div>
                </div>
            )}

            {/* Job Description */}
            <Card className="bg-gray-50 border-gray-200">
                <CardHeader>
                    <CardTitle className="text-gray-900">Job Description</CardTitle>
                </CardHeader>
                <CardContent className="text-gray-500 whitespace-pre-wrap leading-relaxed">
                    {drive.job_description || "No description provided."}
                </CardContent>
            </Card>

            {/* Candidates */}
            <Card className="bg-gray-50 border-gray-200">
                <CardHeader>
                    <CardTitle className="text-gray-900">Applied Candidates</CardTitle>
                    <CardDescription className="text-gray-500">
                        {candidates.length === 0
                            ? drive.status === "draft"
                                ? "Launch the drive first to start receiving applications."
                                : "No candidates have applied yet."
                            : `${candidates.length} candidate(s) have applied.`}
                    </CardDescription>
                </CardHeader>
                {candidates.length > 0 && (
                    <CardContent className="space-y-4">
                        {candidates.map((reg: any) => {
                            const decision = decisions.find(d => d.student_id === reg.student_id);
                            return (
                                <div key={reg.id} className="flex items-center justify-between bg-gray-100 rounded-lg px-4 py-3">
                                    <div className="flex flex-col">
                                        <span className="text-gray-900 text-sm font-medium">
                                            {reg.students?.users?.name || "Student"}
                                        </span>
                                        <span className="text-xs text-gray-500">{reg.students?.users?.email || ""}</span>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <span className={`text-xs px-2 py-0.5 rounded-full border ${STATUS_STYLES[reg.status] || STATUS_STYLES.draft}`}>
                                            Stage: {reg.status}
                                        </span>
                                        
                                        {/* Decision Actions / Badges */}
                                        {decision ? (
                                            <span className={`text-xs px-3 py-1 rounded-sm font-bold ${decision.result === 'hire' ? 'bg-emerald-500 text-gray-900' : 'bg-red-500 text-gray-900'}`}>
                                                {decision.result === 'hire' ? 'HIRED' : 'REJECTED'}
                                            </span>
                                        ) : reg.status === "completed" ? (
                                            <div className="flex gap-2">
                                                <Button size="sm" onClick={() => handleDecision(reg.student_id, 'hire')} className="bg-emerald-600 hover:bg-emerald-700 h-7 text-xs">
                                                    Hire
                                                </Button>
                                                <Button size="sm" onClick={() => handleDecision(reg.student_id, 'reject')} variant="destructive" className="h-7 text-xs">
                                                    Reject
                                                </Button>
                                            </div>
                                        ) : null}
                                    </div>
                                </div>
                            );
                        })}
                    </CardContent>
                )}
                {candidates.length === 0 && (
                    <CardContent className="flex justify-center py-8">
                        <p className="text-gray-400 italic text-sm">Listening for incoming applications...</p>
                    </CardContent>
                )}
            </Card>
        </div>
    );
}
