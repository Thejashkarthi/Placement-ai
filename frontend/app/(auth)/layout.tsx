"use client";

import { useAuthStore } from "@/lib/authStore";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
    const initialize = useAuthStore(state => state.initialize);
    const { role } = useAuthStore();
    const router = useRouter();

    useEffect(() => {
        initialize();
    }, [initialize]);

    useEffect(() => {
        if (role === "company") {
            router.push("/company/dashboard");
        } else if (role === "student") {
            router.push("/student/drives");
        }
    }, [role, router]);

    return (
        <div className="flex h-screen w-full items-center justify-center relative">
            <div className="absolute inset-0 bg-white bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.3),rgba(255,255,255,0))]"></div>
            <div className="z-10 w-full max-w-md p-8">
                {children}
            </div>
        </div>
    );
}
