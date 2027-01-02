"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { Loader2, Sparkles } from "lucide-react";
import Header from "../_components/Header/page";
import { Badge } from "@/components/ui/badge";
import StudentProfileForm from "@/components/StudentProfileForm";

export default function CompleteProfilePage() {
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!isLoaded || !user) return;
    let active = true;

    const checkCompletion = async () => {
      try {
        const res = await fetch("/api/profile/completion", {
          cache: "no-store",
        });
        if (res.ok) {
          const data = (await res.json()) as { profileCompleted?: boolean };
          if (data.profileCompleted) {
            router.replace("/dashboard");
            return;
          }
        }
      } catch {
        // Allow user to fill profile if completion check fails transiently
      } finally {
        if (active) setChecking(false);
      }
    };

    void checkCompletion();
    return () => {
      active = false;
    };
  }, [isLoaded, user, router]);

  if (!isLoaded || !user || checking) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4">
        <Header />
        <div className="max-w-4xl mx-auto mt-20 flex flex-col items-center gap-3 text-gray-300">
          <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
          <p className="text-sm">Checking your student profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 pb-16">
      <Header />
      <div className="max-w-4xl mx-auto px-4 mt-8">
        <div className="text-center mb-8 space-y-2">
          <Badge className="bg-amber-500/20 text-amber-300 border border-amber-500/40">
            <Sparkles className="h-3.5 w-3.5 mr-1.5" />
            Step 1 of 1 · Student Onboarding
          </Badge>
          <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-amber-300 to-amber-600 bg-clip-text text-transparent">
            Complete Your Student Profile
          </h1>
          <p className="text-sm md:text-base text-gray-300 max-w-2xl mx-auto">
            Set up your academic and GATE CSE preparation details to unlock your
            personalised MindGATE dashboard.
          </p>
        </div>

        <StudentProfileForm
          mode="create"
          initialValues={{
            fullName: user.fullName || user.username || "",
          }}
        />
      </div>
    </div>
  );
}
