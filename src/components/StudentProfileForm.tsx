"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  BookOpen,
  Loader2,
  Save,
  Sparkles,
  Target,
  User,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DAILY_STUDY_HOURS,
  DAILY_STUDY_HOURS_LABELS,
  DEGREE_OPTIONS,
  EXAM_CATALOG,
  PREPARATION_STAGES,
  PREPARATION_TYPES,
  TARGET_YEARS,
  type DailyStudyHours,
  type PreparationStage,
  type PreparationType,
} from "@/lib/exam-catalog";

export type StudentProfileFormValues = {
  fullName: string;
  mobileNumber: string;
  collegeName: string;
  degree: string;
  graduationYear: string;
  examCode: "GATE";
  streamCode: "CSE";
  targetYear: number;
  expectedRank: string;
  preparationType: PreparationType | "";
  preparationStage: PreparationStage | "";
  dailyStudyHours: DailyStudyHours | "";
};

type StudentProfileFormProps = {
  mode: "create" | "edit";
  initialValues?: Partial<StudentProfileFormValues>;
};

const DEFAULT_VALUES: StudentProfileFormValues = {
  fullName: "",
  mobileNumber: "",
  collegeName: "",
  degree: "",
  graduationYear: "",
  examCode: "GATE",
  streamCode: "CSE",
  targetYear: 2027,
  expectedRank: "",
  preparationType: "Self-study",
  preparationStage: "",
  dailyStudyHours: "",
};

export default function StudentProfileForm({
  mode,
  initialValues,
}: StudentProfileFormProps) {
  const router = useRouter();
  const [values, setValues] = useState<StudentProfileFormValues>({
    ...DEFAULT_VALUES,
    ...initialValues,
    examCode: "GATE",
    streamCode: "CSE",
  });
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const activeExam = EXAM_CATALOG[0];

  const updateField = <K extends keyof StudentProfileFormValues>(
    key: K,
    value: StudentProfileFormValues[K]
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};

    const trimmedName = values.fullName.trim();
    const trimmedMobile = values.mobileNumber.trim();
    const digitsOnly = trimmedMobile.replace(/\D/g, "");

    if (trimmedName.length < 2) {
      errors.fullName = "Please enter your full name (at least 2 characters).";
    }
    if (digitsOnly.length < 10 || digitsOnly.length > 15) {
      errors.mobileNumber = "Enter a valid mobile number (10–15 digits).";
    }
    if (values.graduationYear.trim()) {
      const grad = Number(values.graduationYear);
      if (!Number.isInteger(grad) || grad < 1990 || grad > 2040) {
        errors.graduationYear = "Graduation year must be between 1990 and 2040.";
      }
    }
    if (values.expectedRank.trim()) {
      const rank = Number(values.expectedRank);
      if (!Number.isInteger(rank) || rank < 1 || rank > 1000000) {
        errors.expectedRank = "Expected rank must be between 1 and 1,000,000.";
      }
    }
    if (!values.preparationType) {
      errors.preparationType = "Please choose your preparation type.";
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      toast.error("Please fix the highlighted fields.");
      return;
    }

    setSubmitting(true);
    setFieldErrors({});

    try {
      const payload = {
        fullName: trimmedName,
        mobileNumber: trimmedMobile,
        collegeName: values.collegeName.trim() || null,
        degree: values.degree.trim() || null,
        graduationYear: values.graduationYear.trim()
          ? Number(values.graduationYear.trim())
          : null,
        examCode: values.examCode,
        streamCode: values.streamCode,
        targetYear: Number(values.targetYear),
        expectedRank: values.expectedRank.trim()
          ? Number(values.expectedRank.trim())
          : null,
        preparationType: values.preparationType,
        preparationStage: values.preparationStage || null,
        dailyStudyHours: values.dailyStudyHours || null,
      };

      const res = await fetch("/api/profile", {
        method: mode === "create" ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data?.fieldErrors && typeof data.fieldErrors === "object") {
          setFieldErrors(data.fieldErrors as Record<string, string>);
        }
        throw new Error(data?.error || "Failed to save student profile.");
      }

      toast.success(
        mode === "create"
          ? "Profile completed! Welcome to MindGATE."
          : "Profile updated successfully."
      );
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not save profile."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Section A — Personal Information */}
      <Card className="bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700 shadow-xl">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gradient-to-r from-amber-400 to-amber-600">
              <User className="h-5 w-5 text-white" />
            </div>
            <div>
              <CardTitle className="text-white">
                Section A — Personal &amp; Academic Details
              </CardTitle>
              <CardDescription className="text-gray-400">
                Basic information shared across all your exam profiles
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="fullName" className="text-gray-200">
              Full Name <span className="text-amber-400">*</span>
            </Label>
            <Input
              id="fullName"
              value={values.fullName}
              onChange={(e) => updateField("fullName", e.target.value)}
              placeholder="e.g. Rahul Sharma"
              maxLength={120}
              className="bg-gray-900/70 border-gray-600 text-white placeholder:text-gray-500"
            />
            {fieldErrors.fullName && (
              <p className="text-xs text-red-400">{fieldErrors.fullName}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="mobileNumber" className="text-gray-200">
              Mobile Number <span className="text-amber-400">*</span>
            </Label>
            <Input
              id="mobileNumber"
              type="tel"
              value={values.mobileNumber}
              onChange={(e) => updateField("mobileNumber", e.target.value)}
              placeholder="e.g. 9876543210"
              maxLength={20}
              className="bg-gray-900/70 border-gray-600 text-white placeholder:text-gray-500"
            />
            {fieldErrors.mobileNumber && (
              <p className="text-xs text-red-400">{fieldErrors.mobileNumber}</p>
            )}
          </div>

          <div className="space-y-2 md:col-span-2">
            <Label htmlFor="collegeName" className="text-gray-200">
              College / University{" "}
              <span className="text-xs text-gray-400">(optional)</span>
            </Label>
            <Input
              id="collegeName"
              value={values.collegeName}
              onChange={(e) => updateField("collegeName", e.target.value)}
              placeholder="e.g. IIT Madras"
              maxLength={160}
              className="bg-gray-900/70 border-gray-600 text-white placeholder:text-gray-500"
            />
            {fieldErrors.collegeName && (
              <p className="text-xs text-red-400">{fieldErrors.collegeName}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label className="text-gray-200">
              Degree <span className="text-xs text-gray-400">(optional)</span>
            </Label>
            <Select
              value={values.degree || "__none__"}
              onValueChange={(val) =>
                updateField("degree", val === "__none__" ? "" : val)
              }
            >
              <SelectTrigger className="w-full bg-gray-900/70 border-gray-600 text-white">
                <SelectValue placeholder="Select degree" />
              </SelectTrigger>
              <SelectContent className="bg-gray-800 border-gray-700 text-white">
                <SelectItem value="__none__">Prefer not to say</SelectItem>
                {DEGREE_OPTIONS.map((deg) => (
                  <SelectItem key={deg} value={deg}>
                    {deg}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="graduationYear" className="text-gray-200">
              Graduation Year{" "}
              <span className="text-xs text-gray-400">(optional)</span>
            </Label>
            <Input
              id="graduationYear"
              type="number"
              min={1990}
              max={2040}
              value={values.graduationYear}
              onChange={(e) => updateField("graduationYear", e.target.value)}
              placeholder="e.g. 2027"
              className="bg-gray-900/70 border-gray-600 text-white placeholder:text-gray-500"
            />
            {fieldErrors.graduationYear && (
              <p className="text-xs text-red-400">
                {fieldErrors.graduationYear}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Section B — Exam Information */}
      <Card className="bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700 shadow-xl">
        <CardHeader>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-gradient-to-r from-blue-400 to-blue-600">
                <Target className="h-5 w-5 text-white" />
              </div>
              <div>
                <CardTitle className="text-white">
                  Section B — Target Exam &amp; Goal
                </CardTitle>
                <CardDescription className="text-gray-400">
                  Preselected for GATE CSE (more exams &amp; streams coming soon)
                </CardDescription>
              </div>
            </div>
            <Badge className="bg-amber-500/20 text-amber-300 border border-amber-500/40">
              {activeExam.examCode} · {activeExam.streamCode}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label className="text-gray-200">Exam</Label>
            <Input
              value={`${activeExam.examCode} — ${activeExam.examName}`}
              disabled
              className="bg-gray-950/60 border-gray-700 text-gray-300"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-gray-200">Stream</Label>
            <Input
              value={`${activeExam.streamCode} — ${activeExam.streamName}`}
              disabled
              className="bg-gray-950/60 border-gray-700 text-gray-300"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-gray-200">
              Target Exam Year <span className="text-amber-400">*</span>
            </Label>
            <Select
              value={String(values.targetYear)}
              onValueChange={(val) => updateField("targetYear", Number(val))}
            >
              <SelectTrigger className="w-full bg-gray-900/70 border-gray-600 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-gray-800 border-gray-700 text-white">
                {TARGET_YEARS.map((yr) => (
                  <SelectItem key={yr} value={String(yr)}>
                    {yr}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="expectedRank" className="text-gray-200">
              Expected Target Rank{" "}
              <span className="text-xs text-gray-400">(goal, optional)</span>
            </Label>
            <Input
              id="expectedRank"
              type="number"
              min={1}
              max={1000000}
              value={values.expectedRank}
              onChange={(e) => updateField("expectedRank", e.target.value)}
              placeholder="e.g. 500"
              className="bg-gray-900/70 border-gray-600 text-white placeholder:text-gray-500"
            />
            {fieldErrors.expectedRank && (
              <p className="text-xs text-red-400">{fieldErrors.expectedRank}</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Section C — Preparation Information */}
      <Card className="bg-gradient-to-br from-gray-800 to-gray-900 border-gray-700 shadow-xl">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-gradient-to-r from-emerald-400 to-emerald-600">
              <BookOpen className="h-5 w-5 text-white" />
            </div>
            <div>
              <CardTitle className="text-white">
                Section C — Preparation Style
              </CardTitle>
              <CardDescription className="text-gray-400">
                Helps tailor future AI study plans and practice recommendations
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label className="text-gray-200">
              Preparation Type <span className="text-amber-400">*</span>
            </Label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PREPARATION_TYPES.map((type) => {
                const selected = values.preparationType === type;
                return (
                  <Button
                    key={type}
                    type="button"
                    variant={selected ? "default" : "outline"}
                    onClick={() => updateField("preparationType", type)}
                    className={
                      selected
                        ? "bg-gradient-to-r from-amber-400 to-amber-600 text-white border-0"
                        : "bg-gray-900/60 border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white"
                    }
                  >
                    {type}
                  </Button>
                );
              })}
            </div>
            {fieldErrors.preparationType && (
              <p className="text-xs text-red-400">
                {fieldErrors.preparationType}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-gray-200">
                Preparation Stage{" "}
                <span className="text-xs text-gray-400">(optional)</span>
              </Label>
              <div className="grid grid-cols-3 gap-2">
                {PREPARATION_STAGES.map((stage) => {
                  const selected = values.preparationStage === stage;
                  return (
                    <Button
                      key={stage}
                      type="button"
                      size="sm"
                      variant={selected ? "default" : "outline"}
                      onClick={() =>
                        updateField(
                          "preparationStage",
                          selected ? "" : stage
                        )
                      }
                      className={
                        selected
                          ? "bg-blue-600 hover:bg-blue-700 text-white border-0"
                          : "bg-gray-900/60 border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white"
                      }
                    >
                      {stage}
                    </Button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <Label className="text-gray-200">
                Daily Study Hours{" "}
                <span className="text-xs text-gray-400">(optional)</span>
              </Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {DAILY_STUDY_HOURS.map((hrs) => {
                  const selected = values.dailyStudyHours === hrs;
                  return (
                    <Button
                      key={hrs}
                      type="button"
                      size="sm"
                      variant={selected ? "default" : "outline"}
                      onClick={() =>
                        updateField("dailyStudyHours", selected ? "" : hrs)
                      }
                      className={
                        selected
                          ? "bg-emerald-600 hover:bg-emerald-700 text-white border-0"
                          : "bg-gray-900/60 border-gray-600 text-gray-300 hover:bg-gray-700 hover:text-white"
                      }
                    >
                      {DAILY_STUDY_HOURS_LABELS[hrs]}
                    </Button>
                  );
                })}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-end gap-3">
        {mode === "edit" && (
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/dashboard")}
            disabled={submitting}
            className="bg-gray-800 border-gray-600 text-gray-200 hover:bg-gray-700"
          >
            Back to Dashboard
          </Button>
        )}
        <Button
          type="submit"
          size="lg"
          disabled={submitting}
          className="bg-gradient-to-r from-amber-400 to-amber-600 hover:from-amber-500 hover:to-amber-700 text-white border-0 min-w-52"
        >
          {submitting ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving Profile...
            </>
          ) : mode === "create" ? (
            <>
              <Sparkles className="mr-2 h-4 w-4" />
              Complete Profile &amp; Continue
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Save Changes
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
