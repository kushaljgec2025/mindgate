"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { ArrowLeft, Loader2, UserCheck } from "lucide-react";
import Link from "next/link";
import Header from "../_components/Header/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import StudentProfileForm, {
  type StudentProfileFormValues,
} from "@/components/StudentProfileForm";

export default function EditProfilePage() {
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [initialValues, setInitialValues] =
    useState<Partial<StudentProfileFormValues> | null>(null);

  useEffect(() => {
    if (!isLoaded || !user) return;
    let active = true;

    const loadProfile = async () => {
      try {
        const res = await fetch("/api/profile", { cache: "no-store" });
        if (res.status === 404) {
          router.replace("/complete-profile");
          return;
        }
        if (!res.ok) {
          throw new Error(`Failed to fetch profile (${res.status})`);
        }
        const data = await res.json();
        const student = data?.student;
        const exam = data?.examProfile;

        if (!student) {
          router.replace("/complete-profile");
          return;
        }

        if (active) {
          setInitialValues({
            fullName: String(student.fullName ?? ""),
            mobileNumber: String(student.mobileNumber ?? ""),
            collegeName: String(student.collegeName ?? ""),
            degree: String(student.degree ?? ""),
            graduationYear:
              student.graduationYear !== null &&
              student.graduationYear !== undefined
                ? String(student.graduationYear)
                : "",
            examCode: "GATE",
            streamCode: "CSE",
            targetYear: Number(exam?.targetYear ?? 2027),
            expectedRank:
              exam?.expectedRank !== null && exam?.expectedRank !== undefined
                ? String(exam.expectedRank)
                : "",
            preparationType: exam?.preparationType ?? "Self-study",
            preparationStage: exam?.preparationStage ?? "",
            dailyStudyHours: exam?.dailyStudyHours ?? "",
          });
        }
      } catch (err) {
        console.error("Failed to load profile:", err);
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadProfile();
    return () => {
      active = false;
    };
  }, [isLoaded, user, router]);

  if (!isLoaded || !user || loading || !initialValues) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4">
        <Header />
        <div className="max-w-4xl mx-auto mt-20 flex flex-col items-center gap-3 text-gray-300">
          <Loader2 className="h-8 w-8 animate-spin text-amber-400" />
          <p className="text-sm">Loading your profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 pb-16">
      <Header />
      <div className="max-w-4xl mx-auto px-4 mt-8">
        <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
          <div className="flex items-center gap-3">
            <Link href="/dashboard">
              <Button
                variant="ghost"
                size="icon"
                className="text-gray-300 hover:text-white hover:bg-gray-800"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-amber-300 to-amber-600 bg-clip-text text-transparent">
                Student Profile
              </h1>
              <p className="text-sm text-gray-400">
                Update your academic and GATE CSE preparation preferences
              </p>
            </div>
          </div>

          <Badge className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
            <UserCheck className="h-3.5 w-3.5 mr-1.5" />
            Profile Complete
          </Badge>
        </div>

        <StudentProfileForm mode="edit" initialValues={initialValues} />
      </div>
    </div>
  );
}
