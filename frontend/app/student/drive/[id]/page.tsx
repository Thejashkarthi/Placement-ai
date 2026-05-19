"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/authStore";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { PresentationIcon, Lock, Unlock, CheckCircle, Navigation, MapPin, Banknote, Briefcase, ChevronRight, ChevronLeft, Trophy } from "lucide-react";
import Link from "next/link";
import { clsx } from "clsx";

export default function DriveTimelinePage() {
    const params = useParams();
    const driveId = params.id as string;
    const { userId } = useAuthStore();
    
    const [drive, setDrive] = useState<any>(null);
    const [rounds, setRounds] = useState<any[]>([]);
    const [registration, setRegistration] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    // PPT State
    const [scriptData, setScriptData] = useState<any>(null);
    const [currentSlide, setCurrentSlide] = useState(0);

    useEffect(() => {
        const fetchDrive = async () => {
            try {
                const effectiveUserId = userId || (typeof window !== "undefined" ? localStorage.getItem("userId") : null);
                const res = await api.get(`/drives/${driveId}`, {
                    params: effectiveUserId ? { user_id: effectiveUserId } : {}
                });
                
                setDrive(res.data.drive);
                setRounds(res.data.drive.rounds || []);
                setRegistration(res.data.registration || { status: "not_registered", current_round: 1 });

                // Check if intro_video_url contains our new JSON script format
                if (res.data.drive.intro_video_url && res.data.drive.intro_video_url.startsWith("{")) {
                    try {
                        setScriptData(JSON.parse(res.data.drive.intro_video_url));
                    } catch (e) {
                        console.error("Failed to parse PPT script", e);
                    }
                }
            } catch (err) {
                console.error("Failed to fetch drive:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchDrive();
    }, [driveId, userId]);

    // Auto-play slides
    useEffect(() => {
        if (!scriptData || !scriptData.slides || scriptData.slides.length === 0) return;
        const timer = setInterval(() => {
            setCurrentSlide(prev => (prev + 1) % scriptData.slides.length);
        }, 8000); // 8 seconds per slide
        return () => clearInterval(timer);
    }, [scriptData]);

    if (loading || !drive) return <div className="py-20 text-center text-gray-500 animate-pulse">Loading drive details...</div>;

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            {/* The new "PPT Session" block */}
            {scriptData ? (
                <Card className="border-gray-200 bg-white overflow-hidden shadow-2xl relative min-h-[400px]">
                    <div className="absolute top-4 left-6 z-10 flex gap-2 items-center">
                        <Badge className="bg-[#C2185B]/20 text-blue-400 border-none backdrop-blur-sm">
                            <PresentationIcon className="w-3 h-3 mr-1" /> AI PPT Session
                        </Badge>
                        <span className="text-gray-400 text-xs font-medium">Slide {currentSlide + 1} of {scriptData.slides.length}</span>
                    </div>

                    <CardContent className="p-10 h-full flex flex-col justify-center">
                        <div className="max-w-2xl mt-8">
                            <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-6 drop-shadow-md">
                                {scriptData.slides[currentSlide]?.title}
                            </h2>
                            <ul className="space-y-4">
                                {scriptData.slides[currentSlide]?.bullet_points.map((pt: string, idx: number) => (
                                    <li key={idx} className="text-gray-600 text-lg md:text-xl flex items-start gap-3">
                                        <span className="text-[#C2185B] mt-1">•</span> {pt}
                                    </li>
                                ))}
                            </ul>
                        </div>
                        
                        {/* Slide Navigation Controls */}
                        <div className="absolute bottom-6 right-6 flex gap-2">
                            <Button 
                                variant="outline" size="icon" className="rounded-full bg-gray-50 border-gray-300 text-gray-500 hover:text-gray-900"
                                onClick={() => setCurrentSlide(prev => Math.max(0, prev - 1))}
                                disabled={currentSlide === 0}
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </Button>
                            <Button 
                                variant="outline" size="icon" className="rounded-full bg-gray-50 border-gray-300 text-gray-500 hover:text-gray-900"
                                onClick={() => setCurrentSlide(prev => Math.min(scriptData.slides.length - 1, prev + 1))}
                                disabled={currentSlide === scriptData.slides.length - 1}
                            >
                                <ChevronRight className="w-4 h-4" />
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            ) : drive.intro_video_url ? (
                <Card className="border-gray-200 bg-white overflow-hidden shadow-2xl">
                    <CardContent className="p-0 relative group">
                        <video src={drive.intro_video_url} autoPlay muted loop className="w-full aspect-video object-cover" />
                    </CardContent>
                </Card>
            ) : null}

            {/* Final Decision Banner */}
            {registration?.decision && (
                <div className={`p-6 rounded-xl border flex flex-col items-center justify-center text-center shadow-2xl ${
                    registration.decision === 'hire' 
                    ? 'bg-emerald-950/40 border-emerald-500 shadow-emerald-500/10' 
                    : 'bg-red-950/40 border-red-500 shadow-red-500/10'
                }`}>
                    <Trophy className={`w-12 h-12 mb-4 ${registration.decision === 'hire' ? 'text-emerald-500' : 'text-red-400 opacity-50'}`} />
                    <h2 className="text-3xl font-bold tracking-tight text-gray-900 mb-2">
                        {registration.decision === 'hire' ? 'Congratulations! You have been Selected!' : 'Application Status Update'}
                    </h2>
                    <p className={`text-lg ${registration.decision === 'hire' ? 'text-emerald-200' : 'text-red-200'}`}>
                        {registration.decision === 'hire' 
                            ? 'The company has decided to HIRE you based on your stellar performance.' 
                            : 'Unfortunately, the company will not be moving forward with your application.'}
                    </p>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="col-span-2 border-gray-200 bg-white">
                    <CardHeader>
                        <CardTitle>Evaluation Timeline</CardTitle>
                        <CardDescription className="flex items-center gap-2 mt-2">
                            <Badge variant="outline" className={(!drive.mode || drive.mode === "strict") ? "border-red-500 text-red-500/80" : "border-[#C2185B] text-[#C2185B]/80"}>
                                {(drive.mode || "STRICT").toUpperCase()} MODE
                            </Badge>
                            {(!drive.mode || drive.mode === "strict") ? "You must pass each preceding round." : "All rounds are unlocked."}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-zinc-800 before:to-transparent">
                        {rounds.map((r, i) => {
                            const isStrict = (!drive.mode || drive.mode === "strict");
                            // For simplicity, using index as round progress marker
                            const currentRoundNumber = registration?.current_round || 1;
                            const isLocked = isStrict && r.round_number > currentRoundNumber;
                            const isCompleted = isStrict && r.round_number < currentRoundNumber;
                            const isCurrent = isStrict && r.round_number === currentRoundNumber;

                            return (
                                <div key={r.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                                    <div className={clsx(
                                        "flex items-center justify-center w-10 h-10 rounded-full border-4 border-zinc-950 shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow transition-colors z-10",
                                        isCompleted ? "bg-emerald-500 text-zinc-950" :
                                            isCurrent || !isStrict ? "bg-[#C2185B] text-zinc-950" :
                                                "bg-gray-100 text-gray-400"
                                    )}>
                                        {isCompleted ? <CheckCircle className="w-5 h-5" /> : isLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                                    </div>
                                    <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-xl border border-gray-200 bg-gray-50 shadow-xl">
                                        <div className="flex items-center justify-between space-x-2 mb-1">
                                            <div className="font-bold text-gray-700">Round {r.round_number}</div>
                                            <Badge variant="secondary" className="capitalize text-xs">{r.round_type}</Badge>
                                        </div>
                                        <div className="text-gray-500 text-sm mb-4">
                                            <span className="block mb-1">Pass Score: {r.passing_score}%</span>
                                            <span className="block">{r.time_limit_minutes} Mins</span>
                                        </div>

                                        {isCompleted ? (
                                            <Button variant="outline" className="w-full text-emerald-600 border-emerald-500/20 bg-emerald-500/10 pointer-events-none">
                                                Completed
                                            </Button>
                                        ) : isLocked ? (
                                            <Button variant="outline" disabled className="w-full">
                                                Locked
                                            </Button>
                                        ) : (
                                            <Link href={`/student/drive/${driveId}/round/${r.id}`}>
                                                <Button className="w-full bg-[#C2185B] hover:bg-[#E91E63] text-gray-900 font-semibold shadow-[0_0_15px_rgba(37,99,235,0.4)]">
                                                    {isCurrent ? "Start Round" : "Revisit Round"} <Navigation className="w-4 h-4 ml-2" />
                                                </Button>
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                        {rounds.length === 0 && <div className="text-center text-gray-400 pt-8">No rounds configured yet.</div>}
                    </CardContent>
                </Card>

                <div className="space-y-6">
                    <Card className="border-gray-200 bg-white/50 backdrop-blur-sm sticky top-24">
                        <CardHeader>
                            <CardTitle>Job Details</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4 text-sm">
                            <div className="flex items-center gap-3 text-gray-500">
                                <Briefcase className="w-4 h-4 text-emerald-600" />
                                <span className="font-medium text-gray-600">{drive.title}</span>
                            </div>
                            <div className="flex items-center gap-3 text-gray-500">
                                <MapPin className="w-4 h-4 text-emerald-600" />
                                <span className="font-medium text-gray-600">{drive.location || "Remote"}</span>
                            </div>
                            <div className="flex items-center gap-3 text-gray-500">
                                <Banknote className="w-4 h-4 text-emerald-600" />
                                <span className="font-medium text-gray-600">{drive.stipend || "Competitive"}</span>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
