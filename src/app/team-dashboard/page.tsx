"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import {
  AlertTriangle,
  Check,
  Code2,
  Copy,
  Database,
  ExternalLink,
  HardDrive,
  RefreshCw,
  ShieldAlert,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import Header from "../_components/Header/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { TeamOverviewResponse } from "@/lib/overview-types";
import DatabasesSection from "./_components/DatabasesSection";
import UsersSection from "./_components/UsersSection";
import StorageSection from "./_components/StorageSection";

type ActiveTab = "databases" | "users" | "storage" | "json";

export default function TeamDashboardPage() {
  const { isLoaded, user } = useUser();
  const [data, setData] = useState<TeamOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [accessError, setAccessError] = useState<{
    status: number;
    message: string;
    email?: string | null;
  } | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("databases");
  const [limit, setLimit] = useState<number>(50);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const endpointPath = `/api/team-overview?limit=${limit}`;

  const fetchOverview = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setAccessError(null);

      try {
        const res = await fetch(endpointPath, { cache: "no-store" });
        const payload = await res.json();

        if (!res.ok) {
          setData(null);
          setAccessError({
            status: res.status,
            message: payload?.error ?? "Unable to load team overview.",
            email: payload?.email ?? null,
          });
          return;
        }

        setData(payload as TeamOverviewResponse);
      } catch (error) {
        setAccessError({
          status: 500,
          message:
            error instanceof Error
              ? error.message
              : "Network error fetching overview.",
        });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [endpointPath]
  );

  useEffect(() => {
    if (isLoaded && user) {
      fetchOverview(false);
    }
  }, [isLoaded, user, fetchOverview]);

  const handleCopyEndpoint = async () => {
    const fullUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}${endpointPath}`
        : endpointPath;
    await navigator.clipboard.writeText(fullUrl);
    setCopiedUrl(true);
    toast.success("Endpoint URL copied");
    setTimeout(() => setCopiedUrl(false), 1800);
  };

  if (!isLoaded || !user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 p-4">
        <Header />
        <div className="mx-auto mt-16 max-w-md text-center text-gray-300">
          Loading session...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-800 pb-12">
      <Header />

      <div className="mx-auto mt-6 max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header Bar */}
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="bg-gradient-to-r from-amber-300 to-amber-500 bg-clip-text text-3xl font-bold text-transparent">
                Team Data Console
              </h1>
              <Badge className="bg-amber-500/20 text-amber-200">
                Read-Only Proxy
              </Badge>
            </div>
            <p className="mt-1 text-sm text-gray-400">
              Aggregates Appwrite Databases, Storage, Appwrite Users, and Clerk
              Users from one protected endpoint without sharing Appwrite keys.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              aria-label="Entries per collection"
              className="h-9 rounded-md border border-gray-700 bg-gray-900 px-3 text-xs text-gray-200"
            >
              <option value={25}>25 per resource</option>
              <option value={50}>50 per resource</option>
              <option value={100}>100 per resource</option>
            </select>

            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchOverview(true)}
              disabled={refreshing || loading}
              className="border-gray-700 bg-gray-900 text-gray-200 hover:bg-gray-800"
            >
              <RefreshCw
                className={`mr-1.5 h-3.5 w-3.5 ${
                  refreshing ? "animate-spin" : ""
                }`}
              />
              Refresh
            </Button>

            <Link href="/dashboard">
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-300 hover:bg-gray-800 hover:text-white"
              >
                App Dashboard
              </Button>
            </Link>
          </div>
        </div>

        {/* Single Endpoint Bar */}
        <Card className="mb-6 border-gray-700 bg-gray-900/90">
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wider text-gray-400">
                Single JSON URL Endpoint
              </p>
              <p className="mt-0.5 truncate font-mono text-sm text-amber-300">
                {endpointPath}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={handleCopyEndpoint}
                className="border-gray-700 bg-gray-950 text-gray-200 hover:bg-gray-800"
              >
                {copiedUrl ? (
                  <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <Copy className="mr-1.5 h-3.5 w-3.5" />
                )}
                Copy URL
              </Button>
              <a
                href={endpointPath}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-8 items-center rounded-md bg-amber-500 px-3 text-xs font-medium text-black transition hover:bg-amber-400"
              >
                Open JSON
                <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
              </a>
            </div>
          </CardContent>
        </Card>

        {/* Access Denied / Config Error */}
        {accessError && (
          <Card className="border-red-500/40 bg-red-950/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-red-200">
                <ShieldAlert className="h-5 w-5 text-red-400" />
                Team Access Restricted ({accessError.status})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-red-100/90">
              <p>{accessError.message}</p>
              {accessError.email && (
                <p className="font-mono text-xs text-red-200/80">
                  Signed in as: {accessError.email}
                </p>
              )}
              <p className="text-xs text-gray-300">
                Ask the project owner to add your verified Clerk email address
                to <code className="text-amber-300">TEAM_ADMIN_EMAILS</code> in{" "}
                <code className="text-amber-300">.env.local</code>.
              </p>
            </CardContent>
          </Card>
        )}

        {/* Loading Skeleton */}
        {loading && !accessError && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            {[0, 1, 2, 3].map((idx) => (
              <Skeleton
                key={idx}
                className="h-28 w-full rounded-xl bg-gray-800/80"
              />
            ))}
          </div>
        )}

        {/* Loaded Data */}
        {!loading && data && (
          <div className="space-y-6">
            {!data.configStatus.appwriteApiKeyConfigured && (
              <div className="flex items-start gap-3 rounded-lg border border-amber-500/50 bg-amber-950/30 p-4 text-sm text-amber-100">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                <div className="space-y-1">
                  <p className="font-semibold">
                    Server Appwrite API Key Required
                  </p>
                  <p className="text-xs text-amber-200/90">
                    Add <code className="font-mono">APPWRITE_API_KEY</code> to{" "}
                    <code className="font-mono">.env.local</code> (without{" "}
                    <code className="font-mono">NEXT_PUBLIC_</code>) with read
                    scopes: <code>databases.read</code>,{" "}
                    <code>collections.read</code>, <code>attributes.read</code>,{" "}
                    <code>documents.read</code>, <code>buckets.read</code>,{" "}
                    <code>files.read</code>, and <code>users.read</code>.
                  </p>
                </div>
              </div>
            )}

            {/* KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="border-gray-700 bg-gray-900/90 text-white">
                <CardContent className="flex items-center justify-between p-4">
                  <div>
                    <p className="text-xs text-gray-400">Databases</p>
                    <p className="text-2xl font-bold">
                      {data.summary.totalDatabases}
                    </p>
                    <p className="text-xs text-gray-400">
                      {data.summary.totalCollections} collections
                    </p>
                  </div>
                  <Database className="h-7 w-7 text-amber-400" />
                </CardContent>
              </Card>

              <Card className="border-gray-700 bg-gray-900/90 text-white">
                <CardContent className="flex items-center justify-between p-4">
                  <div>
                    <p className="text-xs text-gray-400">Database Entries</p>
                    <p className="text-2xl font-bold">
                      {data.summary.totalDocuments}
                    </p>
                    <p className="text-xs text-gray-400">
                      Across all collections
                    </p>
                  </div>
                  <Code2 className="h-7 w-7 text-emerald-400" />
                </CardContent>
              </Card>

              <Card className="border-gray-700 bg-gray-900/90 text-white">
                <CardContent className="flex items-center justify-between p-4">
                  <div>
                    <p className="text-xs text-gray-400">Users</p>
                    <p className="text-2xl font-bold">
                      {data.summary.totalClerkUsers +
                        data.summary.totalAppwriteUsers}
                    </p>
                    <p className="text-xs text-gray-400">
                      {data.summary.totalClerkUsers} Clerk •{" "}
                      {data.summary.totalAppwriteUsers} Appwrite
                    </p>
                  </div>
                  <Users className="h-7 w-7 text-blue-400" />
                </CardContent>
              </Card>

              <Card className="border-gray-700 bg-gray-900/90 text-white">
                <CardContent className="flex items-center justify-between p-4">
                  <div>
                    <p className="text-xs text-gray-400">Storage</p>
                    <p className="text-2xl font-bold">
                      {data.summary.totalFiles}
                    </p>
                    <p className="text-xs text-gray-400">
                      Files in {data.summary.totalBuckets} buckets
                    </p>
                  </div>
                  <HardDrive className="h-7 w-7 text-purple-400" />
                </CardContent>
              </Card>
            </div>

            {/* Navigation Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-800 pb-3">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: "databases", label: "Databases & Entries" },
                    { id: "users", label: "Users (Clerk & Appwrite)" },
                    { id: "storage", label: "Storage & Files" },
                    { id: "json", label: "Raw Endpoint JSON" },
                  ] as const
                ).map((tab) => (
                  <Button
                    key={tab.id}
                    size="sm"
                    variant={activeTab === tab.id ? "default" : "outline"}
                    onClick={() => setActiveTab(tab.id)}
                    className={
                      activeTab === tab.id
                        ? "bg-amber-500 text-black hover:bg-amber-400"
                        : "border-gray-700 bg-gray-900 text-gray-300 hover:bg-gray-800"
                    }
                  >
                    {tab.label}
                  </Button>
                ))}
              </div>

              <span className="text-xs text-gray-400">
                Viewer: <span className="font-mono">{data.viewerEmail}</span> •
                Updated {new Date(data.generatedAt).toLocaleTimeString()}
              </span>
            </div>

            {/* Active Tab Body */}
            {activeTab === "databases" && (
              <DatabasesSection
                databases={data.databases.items}
                error={data.databases.error}
              />
            )}

            {activeTab === "users" && (
              <UsersSection
                clerkUsers={data.clerkUsers}
                appwriteUsers={data.appwriteUsers}
              />
            )}

            {activeTab === "storage" && (
              <StorageSection
                buckets={data.storage.items}
                error={data.storage.error}
              />
            )}

            {activeTab === "json" && (
              <Card className="border-gray-700 bg-gray-900/90">
                <CardHeader className="flex flex-row items-center justify-between pb-3">
                  <CardTitle className="text-base text-white">
                    Response from {endpointPath}
                  </CardTitle>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await navigator.clipboard.writeText(
                        JSON.stringify(data, null, 2)
                      );
                      toast.success("JSON copied to clipboard");
                    }}
                    className="border-gray-700 bg-gray-950 text-gray-200 hover:bg-gray-800"
                  >
                    <Copy className="mr-1.5 h-3.5 w-3.5" />
                    Copy JSON
                  </Button>
                </CardHeader>
                <CardContent>
                  <pre className="max-h-[600px] overflow-auto rounded-lg border border-gray-800 bg-gray-950 p-4 text-xs text-gray-200">
                    {JSON.stringify(data, null, 2)}
                  </pre>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
