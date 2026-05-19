"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/lib/authStore";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export default function NewDrive() {
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [industry, setIndustry] = useState("");
    const [loading, setLoading] = useState(false);
    const { userId, name } = useAuthStore();
    const router = useRouter();

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            await api.post("/drives/", {
                title,
                jd_text: description,
                industry: industry || "Technology",
                user_id: userId,
                company_name: name
            });
            alert("Drive created successfully!");
            router.push("/company/drives");
        } catch (error: any) {
            console.error(error);
            alert("Failed to create drive. Make sure you are logged in as a company.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-2xl mx-auto py-8">
            <Card className="bg-white border-gray-200 shadow-2xl">
                <CardHeader>
                    <CardTitle className="text-3xl text-gray-900">Create New Placement Drive</CardTitle>
                    <CardDescription className="text-gray-500">Target the best talent using AI-driven assessments.</CardDescription>
                </CardHeader>
                <form onSubmit={handleCreate}>
                    <CardContent className="space-y-6">
                        <div className="space-y-2">
                            <Label className="text-gray-600">Job Title / Role</Label>
                            <Input
                                className="bg-gray-50 border-gray-200 text-gray-900"
                                placeholder="e.g. Senior Software Engineer"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-gray-600">Industry / Keyword</Label>
                            <Input
                                className="bg-gray-50 border-gray-200 text-gray-900"
                                placeholder="e.g. Information Technology"
                                value={industry}
                                onChange={(e) => setIndustry(e.target.value)}
                                required
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-gray-600">Job Description</Label>
                            <Textarea
                                className="min-h-[150px] bg-gray-50 border-gray-200 text-gray-900"
                                placeholder="Describe the role, requirements, and responsibilities..."
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                required
                            />
                        </div>
                    </CardContent>
                    <CardFooter className="flex justify-end gap-4 border-t border-zinc-900 pt-6">
                        <Button variant="ghost" type="button" onClick={() => router.back()} className="text-gray-500 hover:text-gray-900">Cancel</Button>
                        <Button type="submit" disabled={loading} className="bg-emerald-600 hover:bg-emerald-700 font-semibold px-8">
                            {loading ? "Creating..." : "Create Drive"}
                        </Button>
                    </CardFooter>
                </form>
            </Card>
        </div>
    );
}
