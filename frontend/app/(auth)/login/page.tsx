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

export default function LoginPage() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const router = useRouter();
    const login = useAuthStore(state => state.login);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await api.post("/auth/login", { email, password });
            const { token, user_id, role, name } = res.data;
            login(token, user_id, role, name);

            if (role === "company") router.push("/company/dashboard");
            else router.push("/student/drives");

        } catch (error: any) {
            alert(error.response?.data?.detail || "Login failed. Invalid credentials.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <Card className="w-full shadow-2xl border-gray-200 bg-white/50 backdrop-blur-xl">
            <CardHeader className="space-y-1">
                <CardTitle className="text-3xl font-bold tracking-tight text-center">PlacementAI</CardTitle>
                <CardDescription className="text-center text-gray-500">
                    Enter your credentials to access your account
                </CardDescription>
            </CardHeader>
            <form onSubmit={handleLogin}>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input id="email" type="email" placeholder="m@example.com" value={email} onChange={e => setEmail(e.target.value)} required />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="password">Password</Label>
                        <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
                    </div>
                </CardContent>
                <CardFooter className="flex flex-col space-y-4">
                    <Button type="submit" className="w-full font-semibold" disabled={loading}>
                        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Sign In"}
                    </Button>
                    <div className="text-center text-sm text-gray-500">
                        Don't have an account?{" "}
                        <Link href="/register" className="text-[#C2185B] hover:text-blue-400">
                            Register here
                        </Link>
                    </div>
                </CardFooter>
            </form>
        </Card>
    );
}
