"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/authStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import Link from "next/link";
import { Loader2 } from "lucide-react";

export default function RegisterPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [name, setName] = useState("");
    const [role, setRole] = useState<"company" | "student">("student");
    const [loading, setLoading] = useState(false);
    const router = useRouter();
    const login = useAuthStore(state => state.login);

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            await api.post("/auth/register", { email, password, name, role });

            // Auto login after registration
            const loginRes = await api.post("/auth/login", { email, password });
            const { token, user_id, role: userRole } = loginRes.data;
            login(token, user_id, userRole, name);

            alert("Registration successful! Welcome to PlacementAI.");

            if (userRole === "company") router.push("/company/dashboard");
            else router.push("/student/drives");

        } catch (error: any) {
            alert(error.response?.data?.detail || "Registration failed. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Card className="w-full shadow-2xl border-gray-200 bg-white/50 backdrop-blur-xl">
            <CardHeader className="space-y-1">
                <CardTitle className="text-3xl font-bold tracking-tight text-center">Create Account</CardTitle>
                <CardDescription className="text-center text-gray-500">
                    Join the AI-powered placement platform
                </CardDescription>
            </CardHeader>
            <form onSubmit={handleRegister}>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="name">Full Name / Company Name</Label>
                        <Input id="name" placeholder="John Doe / Acme Corp" value={name} onChange={e => setName(e.target.value)} required />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input id="email" type="email" placeholder="m@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="password">Password</Label>
                        <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
                    </div>
                    <div className="space-y-3 pt-2">
                        <Label>I am a...</Label>
                        <div className="flex space-x-6">
                            <label className="flex items-center space-x-2 cursor-pointer group">
                                <input
                                    type="radio"
                                    name="role"
                                    value="student"
                                    checked={role === "student"}
                                    onChange={() => setRole("student")}
                                    className="w-4 h-4 text-emerald-600 bg-gray-50 border-gray-300 focus:ring-emerald-500/50 cursor-pointer"
                                />
                                <span className="group-hover:text-gray-900 transition-colors">Student</span>
                            </label>
                            <label className="flex items-center space-x-2 cursor-pointer group">
                                <input
                                    type="radio"
                                    name="role"
                                    value="company"
                                    checked={role === "company"}
                                    onChange={() => setRole("company")}
                                    className="w-4 h-4 text-emerald-600 bg-gray-50 border-gray-300 focus:ring-emerald-500/50 cursor-pointer"
                                />
                                <span className="group-hover:text-gray-900 transition-colors">Company</span>
                            </label>
                        </div>
                    </div>
                </CardContent>
                <CardFooter className="flex flex-col space-y-4">
                    <Button type="submit" className="w-full font-semibold" disabled={loading}>
                        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Sign Up"}
                    </Button>
                    <div className="text-center text-sm text-gray-500">
                        Already have an account?{" "}
                        <Link href="/login" className="text-[#C2185B] hover:text-blue-400">
                            Sign in here
                        </Link>
                    </div>
                </CardFooter>
            </form>
        </Card>
    );
}
