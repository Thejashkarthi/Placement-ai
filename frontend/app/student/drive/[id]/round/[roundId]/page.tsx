"use client";
import React, { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { api } from "@/lib/api";

import Editor from "@monaco-editor/react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Timer, ArrowRight, Upload, Play, CheckCircle2, XCircle } from "lucide-react";
import { clsx } from "clsx";

import { useAuthStore } from "@/lib/authStore";

export default function RoundEvaluationPage() {
    const params = useParams();
    const { userId } = useAuthStore();
    const [round, setRound] = useState<any>(null);
    const [step, setStep] = useState(0);
    const [answers, setAnswers] = useState<any>({});
    const [submitting, setSubmitting] = useState(false);
    const [timeLeft, setTimeLeft] = useState<number | null>(null);
    const [result, setResult] = useState<any>(null); // holds submission result for review screen
    const router = useRouter();
    const timerRef = useRef<any>(null);

    useEffect(() => {
        const fetchRound = async () => {
            try {
                const roundId = Array.isArray(params.roundId) ? params.roundId[0] : params.roundId;
                const driveId = Array.isArray(params.id) ? params.id[0] : params.id;
                const res = await api.get(`/rounds/${roundId}`);
                if (res.data.round) {
                    const r = res.data.round;
                    const mappedRound = {
                        ...r,
                        type: r.round_type,
                        questions_json: r.config,
                        duration_mins: r.time_limit_minutes ?? 45,
                        name: r.round_type.toUpperCase() + " Evaluation"
                    };
                    setRound(mappedRound);
                    setTimeLeft((r.time_limit_minutes ?? 45) * 60);

                    try {
                        const startRes = await api.post(`/rounds/${roundId}/start`, {
                            student_id: userId,
                            drive_id: driveId
                        });
                        console.log("Round started:", startRes.data);
                    } catch (startErr: any) {
                        const errMsg = startErr.response?.data?.detail || String(startErr);
                        console.error("Failed to start round:", errMsg);
                        alert(`Warning: Could not initialize attempt record. Error: ${errMsg}`);
                    }
                }
            } catch (err) {
                console.error("Failed to fetch round data", err);
                alert("Error loading test environment. Please try again.");
            }
        };
        if (params.roundId) fetchRound();
    }, [params.roundId]);

    // Countdown timer
    useEffect(() => {
        if (timeLeft === null) return;
        if (timeLeft <= 0) {
            handleSubmit();
            return;
        }
        timerRef.current = setTimeout(() => setTimeLeft(t => (t ?? 1) - 1), 1000);
        return () => clearTimeout(timerRef.current);
    }, [timeLeft]);

    const handleSubmit = async () => {
        clearTimeout(timerRef.current);
        setSubmitting(true);
        const roundId = Array.isArray(params.roundId) ? params.roundId[0] : params.roundId;
        const driveId = Array.isArray(params.id) ? params.id[0] : params.id;
        try {
            const res = await api.post(`/rounds/${roundId}/submit`, {
                student_id: userId,
                drive_id: driveId,
                answers
            });
            const score = res.data.score;
            const actionPayload = res.data.action || {};
            const action = typeof actionPayload === 'string' ? actionPayload : actionPayload.action;
            const cutoff = actionPayload.cutoff ?? 0;

            // For aptitude rounds: show the review screen instead of alerting
            if (round?.type === 'aptitude') {
                setResult({ score, action, cutoff, driveId, answers, questions: round.questions_json?.mcq_questions ?? [] });
                setSubmitting(false);
            } else {
                let msg = `✅ Submitted! Score: ${score}/100.`;
                if (action === "eliminated") msg = `❌ Score: ${score}/100 — Below cutoff (${cutoff}%). Eliminated.`;
                if (action === "advanced") msg = `✅ Score: ${score}/100 — Passed! You advanced to the next round.`;
                if (action === "completed") msg = `🎉 Score: ${score}/100 — All rounds complete!`;
                alert(msg);
                setTimeout(() => { router.push(`/student/drive/${driveId}`); }, 1500);
            }
        } catch (e: any) {
            const msg = e.response?.data?.detail || e.response?.data?.message || "Failed to submit. Please try again.";
            alert(msg);
            setSubmitting(false);
        }
    };

    if (!round) return <div className="text-center py-20 animate-pulse text-gray-500">Loading secure round environment...</div>;

    // Show aptitude results review screen after submission
    if (result && round?.type === 'aptitude') {
        return <AptitudeResultsScreen result={result} onContinue={() => router.push(`/student/drive/${result.driveId}`)} />;
    }

    const handleNext = async () => {
        const roundId = Array.isArray(params.roundId) ? params.roundId[0] : params.roundId;
        if (round.type === "hr") {
            try {
                await api.patch(`/rounds/${roundId}/autosave`, {
                    student_id: userId,
                    answers
                });
            } catch (e) {
                console.error("Autosave failed", e);
            }
        }
        setStep(s => s + 1);
    };

    const isApti = round.type === "aptitude";
    const isCoding = round.type === "coding";
    const isHR = round.type === "hr";

    const mins = Math.floor((timeLeft ?? 0) / 60).toString().padStart(2, "0");
    const secs = ((timeLeft ?? 0) % 60).toString().padStart(2, "0");
    const timerColor = (timeLeft ?? 999) < 120 ? "text-red-400" : "text-emerald-500";

    return (
        <div style={{ maxWidth: "1152px", margin: "0 auto", minHeight: "100vh", display: "flex", flexDirection: "column", padding: "24px 16px", boxSizing: "border-box" }}>
            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px", paddingBottom: "16px", borderBottom: "1px solid #27272a" }}>
                <div>
                    <h1 style={{ fontSize: "1.5rem", fontWeight: 700, margin: 0 }}>{round.name}</h1>
                    <p style={{ color: "#71717a", textTransform: "capitalize", margin: "4px 0 0" }}>{round.type} Round</p>
                </div>
                <div style={{
                    display: "flex", alignItems: "center", gap: "8px",
                    background: "#18181b", border: "1px solid #27272a",
                    padding: "8px 16px", borderRadius: "10px",
                    fontFamily: "monospace", fontSize: "1.1rem", fontWeight: 700,
                    color: (timeLeft ?? 999) < 120 ? "#f87171" : "#34d399"
                }}>
                    <Timer className="w-5 h-5" /> {mins}:{secs}
                </div>
            </div>

            {/* Content — scrollable so buttons are always reachable */}
            <div style={{ flex: 1, overflowY: "auto" }}>
                {isApti && <AptitudeRound round={round} step={step} answers={answers} setAnswers={setAnswers} onNext={handleNext} onSubmit={handleSubmit} submitting={submitting} />}
                {isCoding && <CodingRound round={round} answers={answers} setAnswers={setAnswers} onSubmit={handleSubmit} submitting={submitting} />}
                {isHR && <HRRound round={round} step={step} answers={answers} setAnswers={setAnswers} onNext={handleNext} onSubmit={handleSubmit} submitting={submitting} />}
            </div>
        </div>
    );
}

// ── APTITUDE RESULTS SCREEN ──────────────────────────────────────────────────
function AptitudeResultsScreen({ result, onContinue }: { result: any; onContinue: () => void }): React.ReactElement {
    const { score, action, cutoff, questions, answers } = result;
    const passed = action === 'advanced' || action === 'completed';
    const correct = questions.filter((q: any) => answers[q.id] === q.correct_key).length;
    const total = questions.length;

    const actionLabel: Record<string, string> = {
        advanced: '✅ Round Passed — You advanced to the next round!',
        completed: '🎉 All Rounds Complete!',
        eliminated: `❌ Not Qualified — Score below cutoff (${cutoff}%)`,
    };

    return (
        <div style={{ maxWidth: '760px', margin: '0 auto', padding: '32px 16px' }}>
            {/* Score Hero */}
            <div style={{
                borderRadius: '20px',
                padding: '36px',
                marginBottom: '32px',
                textAlign: 'center',
                background: passed ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)',
                border: `2px solid ${passed ? '#10b981' : '#ef4444'}`,
            }}>
                <div style={{ fontSize: '4rem', fontWeight: 800, marginBottom: '8px', color: passed ? '#34d399' : '#f87171' }}>
                    {score}<span style={{ fontSize: '2rem', color: '#71717a' }}>/100</span>
                </div>
                <div style={{ fontSize: '1rem', fontWeight: 600, color: passed ? '#6ee7b7' : '#fca5a5', marginBottom: '4px' }}>
                    {correct} of {total} questions correct
                </div>
                <div style={{ marginTop: '12px', fontSize: '0.95rem', color: '#d4d4d8' }}>
                    {actionLabel[action] ?? `Submitted — Score: ${score}/100`}
                </div>
            </div>

            {/* Question-by-question review */}
            <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '20px', color: '#0f172a' }}>
                📋 Review Your Answers
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {questions.map((q: any, idx: number) => {
                    const studentAnswer = answers[q.id];
                    const isCorrect = studentAnswer === q.correct_key;
                    const borderColor = isCorrect ? '#10b981' : '#ef4444';
                    const bgColor = isCorrect ? 'rgba(16,185,129,0.06)' : 'rgba(239,68,68,0.06)';

                    return (
                        <div key={q.id} style={{ background: bgColor, border: `1px solid ${borderColor}`, borderRadius: '16px', padding: '24px' }}>
                            {/* Question header */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px', gap: '12px' }}>
                                <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600 }}>
                                    Q{idx + 1} · {q.topic}
                                </div>
                                <span style={{
                                    fontSize: '0.75rem', fontWeight: 700, padding: '2px 10px', borderRadius: '999px',
                                    background: isCorrect ? '#10b981' : '#ef4444', color: '#fff', flexShrink: 0
                                }}>
                                    {isCorrect ? 'CORRECT' : 'WRONG'}
                                </span>
                            </div>
                            <p style={{ fontSize: '1.05rem', fontWeight: 600, color: '#0f172a', marginBottom: '16px', lineHeight: 1.6 }}>{q.question}</p>

                            {/* Options */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
                                {q.options.map((opt: any) => {
                                    const isStudentPick = opt.key === studentAnswer;
                                    const isRightAnswer = opt.key === q.correct_key;
                                    let bg = '#ffffff', border = '#e2e8f0', color = '#334155';
                                    if (isRightAnswer) { bg = 'rgba(16,185,129,0.1)'; border = '#10b981'; color = '#065f46'; }
                                    else if (isStudentPick && !isRightAnswer) { bg = 'rgba(239,68,68,0.1)'; border = '#ef4444'; color = '#991b1b'; }

                                    return (
                                        <div key={opt.key} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 14px', borderRadius: '10px', background: bg, border: `1px solid ${border}` }}>
                                            <span style={{ fontWeight: 700, color, fontSize: '0.85rem', minWidth: '20px' }}>{opt.key}</span>
                                            <span style={{ color, fontSize: '0.95rem', fontWeight: 500 }}>{opt.value}</span>
                                            {isRightAnswer && <span style={{ marginLeft: 'auto', fontSize: '0.75rem', color: '#059669', fontWeight: 800 }}>✓ Correct</span>}
                                            {isStudentPick && !isRightAnswer && <span style={{ marginLeft: 'auto', fontSize: '0.75rem', color: '#b91c1c', fontWeight: 800 }}>✗ Your answer</span>}
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Explanation */}
                            {q.explanation && (
                                <div style={{ background: 'rgba(194,24,91,0.06)', border: '1px solid rgba(194,24,91,0.2)', borderRadius: '10px', padding: '14px 18px' }}>
                                    <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#C2185B', letterSpacing: '0.02em', textTransform: 'uppercase' }}>💡 Explanation: </span>
                                    <span style={{ fontSize: '0.9rem', color: '#334155', fontWeight: 500, lineHeight: 1.6 }}>{q.explanation}</span>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Continue button */}
            <div style={{ marginTop: '32px', textAlign: 'center' }}>
                <button
                    onClick={onContinue}
                    style={{
                        padding: '14px 40px', borderRadius: '12px', fontSize: '1rem', fontWeight: 700, cursor: 'pointer',
                        background: passed ? '#10b981' : '#C2185B', color: '#fff', border: 'none',
                        boxShadow: '0 4px 14px rgba(0,0,0,0.1)'
                    }}
                >
                    {passed ? 'Continue to Next Round →' : 'Back to Drive'}
                </button>
            </div>
        </div>
    );
}

// ── APTITUDE UI ─────────────────────────────────────────────────────────────
function AptitudeRound({ round, step, answers, setAnswers, onNext, onSubmit, submitting }: any): React.ReactElement {
    const allQuestions = round.questions_json?.mcq_questions ?? [];
    // DEV MODE: cap to 5 questions for faster testing
    const DEV_QUESTION_LIMIT = 5;
    const qs = allQuestions.slice(0, DEV_QUESTION_LIMIT);

    if (!qs.length) {
        return <div style={{ color: "#f87171", textAlign: "center", paddingTop: "80px" }}>No aptitude questions found in this round.</div>;
    }

    const q = qs[step];
    const isLast = step === qs.length - 1;
    const val = answers[q.id] || "";

    const selectOption = (key: string) => {
        setAnswers((prev: any) => ({ ...prev, [q.id]: key }));
    };

    return (
        <div style={{ maxWidth: "640px", margin: "24px auto 0", width: "100%" }}>
            {/* Progress header */}
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: "14px", marginBottom: "8px", color: "#64748b", fontWeight: 600 }}>
                <span>Question {step + 1} of {qs.length}</span>
                <span style={{ color: "#C2185B", textTransform: "capitalize", fontWeight: 700 }}>{q.topic}</span>
            </div>
            <Progress value={((step + 1) / qs.length) * 100} className="h-1 mb-6" />

            {/* Question card with formal light inline styles */}
            <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "16px", padding: "32px", boxShadow: "0 2px 8px rgba(0,0,0,0.03)" }}>
                <h2 style={{ fontSize: "1.2rem", fontWeight: 700, marginBottom: "28px", lineHeight: 1.65, color: "#0f172a" }}>
                    {q.question}
                </h2>

                {/* Options — use native <input type="radio"> for guaranteed visibility */}
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                    {q.options.map((opt: any) => {
                        const selected = val === opt.key;
                        return (
                            <label
                                key={opt.key}
                                htmlFor={`opt-${q.id}-${opt.key}`}
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    gap: "14px",
                                    padding: "14px 18px",
                                    borderRadius: "12px",
                                    cursor: "pointer",
                                    border: selected ? "2px solid #C2185B" : "2px solid #cbd5e1",
                                    background: selected ? "rgba(194, 24, 91, 0.05)" : "#f8fafc",
                                    transition: "all 0.15s ease",
                                    userSelect: "none",
                                }}
                            >
                                <input
                                    type="radio"
                                    id={`opt-${q.id}-${opt.key}`}
                                    name={`question-${q.id}`}
                                    value={opt.key}
                                    checked={selected}
                                    onChange={() => selectOption(opt.key)}
                                    style={{
                                        width: "18px",
                                        height: "18px",
                                        accentColor: "#C2185B",
                                        cursor: "pointer",
                                        flexShrink: 0,
                                    }}
                                />
                                <span style={{ color: selected ? "#9d1248" : "#334155", fontSize: "15px", fontWeight: selected ? 600 : 500, lineHeight: 1.5 }}>
                                    {opt.value}
                                </span>
                            </label>
                        );
                    })}
                </div>

                {/* Navigation */}
                <div style={{ marginTop: "36px", display: "flex", justifyContent: "flex-end" }}>
                    {!isLast ? (
                        <Button onClick={onNext} disabled={!val} className="w-full md:w-auto bg-[#C2185B] hover:bg-[#E91E63] disabled:opacity-40">
                            Next Question <ArrowRight className="ml-2 w-4 h-4" />
                        </Button>
                    ) : (
                        <Button onClick={onSubmit} disabled={!val || submitting} className="w-full md:w-auto bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40">
                            {submitting ? "Evaluating..." : "Submit Round"} <Upload className="ml-2 w-4 h-4" />
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );
}

// ── HR UI ───────────────────────────────────────────────────────────────────
function HRRound({ round, step, answers, setAnswers, onNext, onSubmit, submitting }: any): React.ReactElement {
    const qs = round.questions_json?.hr_questions ?? [];
    if (!qs.length) return <div className="text-center py-20 text-red-400">No HR questions found in this round.</div>;

    const q = qs[step];
    const isLast = step === qs.length - 1;
    const val = answers[q.id] || "";
    const wordCount = val.trim() === "" ? 0 : val.trim().split(/\s+/).length;
    const isValid = wordCount >= 50 && wordCount <= 300;

    return (
        <div className="max-w-3xl mx-auto w-full mt-6">
            <div className="flex justify-between text-sm text-gray-500 mb-2">
                <span>Question {step + 1} of {qs.length}</span>
                <span className="capitalize text-purple-400">{q.type} Question</span>
            </div>
            <Progress value={((step + 1) / qs.length) * 100} className="h-1 mb-6" />

            <Card className="border-gray-200 bg-white p-6 md:p-8">
                <h2 className="text-2xl font-bold mb-6 leading-relaxed">{q.question}</h2>

                <div className="relative">
                    <Textarea
                        placeholder="Type your answer here... Be reflective and specific (50–300 words)."
                        className="min-h-[250px] resize-none text-base leading-relaxed bg-gray-50 border-gray-300 focus:border-purple-500"
                        value={val}
                        onChange={e => setAnswers((prev: any) => ({ ...prev, [q.id]: e.target.value }))}
                    />
                    <div className={clsx(
                        "absolute right-3 bottom-3 text-xs font-mono font-semibold",
                        wordCount === 0 ? "text-gray-400" : isValid ? "text-emerald-500" : "text-red-400"
                    )}>
                        {wordCount} / 300 words
                    </div>
                </div>
                {!isValid && val.length > 0 && (
                    <p className="text-xs text-red-400 mt-2">
                        {wordCount < 50 ? `Need at least ${50 - wordCount} more words.` : "Answer is too long, please shorten it."}
                    </p>
                )}

                <div className="mt-8 flex justify-end">
                    {!isLast ? (
                        <Button onClick={onNext} disabled={!isValid} className="w-full md:w-auto bg-purple-600 hover:bg-purple-500 disabled:opacity-40">
                            Next Question <ArrowRight className="ml-2 w-4 h-4" />
                        </Button>
                    ) : (
                        <Button onClick={onSubmit} disabled={!isValid || submitting} className="w-full md:w-auto bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40">
                            {submitting ? "Reviewing answers..." : "Submit HR Round"} <Upload className="ml-2 w-4 h-4" />
                        </Button>
                    )}
                </div>
            </Card>
        </div>
    );
}

// ── CODING UI ───────────────────────────────────────────────────────────────
function CodingRound({ round, answers, setAnswers, onSubmit, submitting }: any): React.ReactElement {
    const cq = round.questions_json?.coding_question;
    if (!cq) return <div className="text-center py-20 text-red-400">No coding question found in this round.</div>;

    const [lang, setLang] = useState("python");
    const [code, setCode] = useState("# Write your solution here\n");
    const [runRes, setRunRes] = useState<any>(null);
    const [running, setRunning] = useState(false);

    useEffect(() => {
        setAnswers({ [cq.id]: code, language_id: lang === "python" ? 71 : lang === "javascript" ? 63 : 54 });
    }, [code, lang, cq.id]);

    const runVisibleTests = async () => {
        setRunning(true);
        try {
            const res = await api.post(`/rounds/${round.id}/run_code`, {
                code,
                language_id: lang === "python" ? 71 : lang === "javascript" ? 63 : 54
            });
            setRunRes(res.data);
        } catch (e: any) {
            alert(e.response?.data?.detail || "Failed to run tests.");
        } finally {
            setRunning(false);
        }
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-full min-h-[600px]">
            {/* Left: Problem */}
            <div className="border border-gray-200 rounded-xl bg-white overflow-y-auto max-h-[75vh] p-6 space-y-6 flex flex-col">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight mb-2">{cq.title}</h2>
                    <p className="text-gray-600 leading-relaxed whitespace-pre-wrap">{cq.description}</p>
                </div>

                <div className="space-y-2">
                    <h3 className="font-semibold text-gray-700">Examples:</h3>
                    {cq.examples?.map((ex: any, i: number) => (
                        <div key={i} className="bg-gray-50 border border-gray-200 p-3 rounded text-sm font-mono text-gray-600 space-y-1">
                            <div><span className="text-gray-400 font-sans">Input:</span> {ex.input}</div>
                            <div><span className="text-gray-400 font-sans">Output:</span> {ex.output}</div>
                            {ex.explanation && <div className="text-gray-500 font-sans italic text-xs mt-1">Explanation: {ex.explanation}</div>}
                        </div>
                    ))}
                </div>

                <div className="space-y-2">
                    <h3 className="font-semibold text-gray-700">Constraints:</h3>
                    <ul className="list-disc pl-5 text-sm font-mono text-gray-500 space-y-1">
                        {cq.constraints?.map((c: string, i: number) => <li key={i}>{c}</li>)}
                    </ul>
                </div>

                <Accordion className="mt-auto border-t border-gray-200 pt-2">
                    <AccordionItem value="hints">
                        <AccordionTrigger className="text-sm font-medium hover:text-blue-400 hover:no-underline">Show Hints</AccordionTrigger>
                        <AccordionContent className="text-sm text-gray-500 bg-gray-50 p-3 rounded border border-gray-200">
                            <ul className="list-disc pl-5 space-y-1">
                                {cq.hints?.map((h: string, i: number) => <li key={i}>{h}</li>)}
                            </ul>
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
            </div>

            {/* Right: Editor */}
            <div className="flex flex-col gap-0 border border-gray-200 rounded-xl bg-white overflow-hidden" style={{ minHeight: "500px" }}>
                <div className="flex justify-between items-center p-3 bg-gray-50 border-b border-gray-200 shrink-0">
                    <Select value={lang} onValueChange={(val: any) => setLang(val)}>
                        <SelectTrigger className="w-[160px] h-8 bg-white border-gray-200 text-xs">
                            <SelectValue placeholder="Language" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="python">Python 3</SelectItem>
                            <SelectItem value="javascript">JavaScript</SelectItem>
                            <SelectItem value="cpp">C++</SelectItem>
                        </SelectContent>
                    </Select>
                    <div className="flex gap-2">
                        <Button size="sm" variant="secondary" onClick={runVisibleTests} disabled={running} className="h-8 text-xs font-semibold hover:bg-gray-100">
                            <Play className="w-3 h-3 mr-1" /> {running ? "Running..." : "Run Tests"}
                        </Button>
                        <Button size="sm" onClick={onSubmit} disabled={submitting} className="h-8 text-xs font-semibold bg-emerald-600 hover:bg-emerald-500">
                            {submitting ? "Submitting..." : "Submit Code"}
                        </Button>
                    </div>
                </div>

                <div style={{ flex: 1, position: "relative", minHeight: "450px" }}>
                    <Editor
                        height="450px"
                        language={lang}
                        theme="vs-dark"
                        value={code}
                        onChange={(val) => setCode(val || "")}
                        options={{ minimap: { enabled: false }, fontSize: 14, fontFamily: "monospace" }}
                    />
                </div>

                {runRes && (
                    <div className="bg-gray-50 border-t border-gray-200 p-4 shrink-0 max-h-48 overflow-y-auto">
                        <div className="flex justify-between items-center mb-3">
                            <h4 className="font-semibold text-sm">Test Results</h4>
                            <Badge variant="outline" className={runRes.passed === runRes.total ? "text-emerald-500 border-emerald-500" : "text-red-400 border-red-500"}>
                                {runRes.passed}/{runRes.total} Passed
                            </Badge>
                        </div>
                        <div className="space-y-2">
                            {runRes.visible_results.map((r: any, i: number) => (
                                <div key={i} className="text-xs font-mono grid grid-cols-3 bg-white p-2 rounded border border-gray-200 gap-4">
                                    <div>
                                        <span className="text-gray-400 block mb-1 font-sans">Status</span>
                                        {r.passed
                                            ? <span className="text-emerald-500 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" /> Passed</span>
                                            : <span className="text-red-400 flex items-center gap-1"><XCircle className="w-3 h-3" /> Failed</span>}
                                    </div>
                                    <div>
                                        <span className="text-gray-400 block mb-1 font-sans">Expected</span>
                                        <span className="text-gray-900 truncate block">{r.expected}</span>
                                    </div>
                                    <div>
                                        <span className="text-gray-400 block mb-1 font-sans">Output</span>
                                        <span className="text-gray-600 truncate block">{r.actual_output || "—"}</span>
                                    </div>
                                    {(r.stderr || r.compile_error) && (
                                        <div className="col-span-3 mt-2 bg-red-950/40 text-red-400 p-2 rounded text-[11px] overflow-x-auto whitespace-pre">
                                            {r.compile_error || r.stderr}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
