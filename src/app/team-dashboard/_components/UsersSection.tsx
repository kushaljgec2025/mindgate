"use client";

import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { AlertTriangle, Search, ShieldCheck, Users } from "lucide-react";
import type {
  OverviewAppwriteUser,
  OverviewClerkUser,
} from "@/lib/overview-types";

interface UsersSectionProps {
  clerkUsers: {
    total: number;
    items: OverviewClerkUser[];
    error?: string;
  };
  appwriteUsers: {
    total: number;
    items: OverviewAppwriteUser[];
    error?: string;
  };
}

export default function UsersSection({
  clerkUsers,
  appwriteUsers,
}: UsersSectionProps) {
  const [search, setSearch] = useState("");

  const filteredClerk = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clerkUsers.items;
    return clerkUsers.items.filter((u) =>
      [u.id, u.firstName, u.lastName, u.username, u.primaryEmail]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [clerkUsers.items, search]);

  const filteredAppwrite = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return appwriteUsers.items;
    return appwriteUsers.items.filter((u) =>
      [u.$id, u.name, u.email, u.phone, ...u.labels]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [appwriteUsers.items, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-gray-300">
          Showing Clerk Users ({clerkUsers.items.length} of {clerkUsers.total})
          and Appwrite Users ({appwriteUsers.items.length} of{" "}
          {appwriteUsers.total})
        </p>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or ID..."
            className="border-gray-700 bg-gray-950 pl-8 text-sm text-white placeholder:text-gray-500"
          />
        </div>
      </div>

      {/* Clerk Users */}
      <Card className="border-gray-700 bg-gray-900/90">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between text-base text-white">
            <span className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-blue-400" />
              Clerk Users
            </span>
            <Badge className="bg-blue-500/20 text-blue-200">
              {clerkUsers.total} total
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {clerkUsers.error && (
            <div className="mb-3 flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-950/30 p-3 text-xs text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>{clerkUsers.error}</span>
            </div>
          )}

          {filteredClerk.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-400">
              No Clerk users found.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-gray-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-950 text-gray-400">
                  <tr>
                    <th className="border-b border-gray-800 px-3 py-2.5">User</th>
                    <th className="border-b border-gray-800 px-3 py-2.5">
                      Primary Email
                    </th>
                    <th className="border-b border-gray-800 px-3 py-2.5">
                      User ID
                    </th>
                    <th className="border-b border-gray-800 px-3 py-2.5">
                      Status
                    </th>
                    <th className="border-b border-gray-800 px-3 py-2.5">
                      Created
                    </th>
                    <th className="border-b border-gray-800 px-3 py-2.5">
                      Last Sign-In
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/80 text-gray-200">
                  {filteredClerk.map((u) => {
                    const fullName =
                      [u.firstName, u.lastName].filter(Boolean).join(" ") ||
                      u.username ||
                      "Unnamed";
                    return (
                      <tr key={u.id} className="hover:bg-gray-800/50">
                        <td className="px-3 py-2.5 font-medium text-white">
                          {fullName}
                        </td>
                        <td className="px-3 py-2.5 font-mono">
                          {u.primaryEmail ?? "—"}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-gray-400">
                          {u.id}
                        </td>
                        <td className="px-3 py-2.5">
                          {u.banned ? (
                            <Badge className="bg-red-500/20 text-red-200">
                              Banned
                            </Badge>
                          ) : u.locked ? (
                            <Badge className="bg-orange-500/20 text-orange-200">
                              Locked
                            </Badge>
                          ) : (
                            <Badge className="bg-emerald-500/20 text-emerald-200">
                              Active
                            </Badge>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-gray-400">
                          {new Date(u.createdAt).toLocaleDateString()}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5 text-gray-400">
                          {u.lastSignInAt
                            ? new Date(u.lastSignInAt).toLocaleString()
                            : "Never"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Appwrite Users */}
      <Card className="border-gray-700 bg-gray-900/90">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between text-base text-white">
            <span className="flex items-center gap-2">
              <Users className="h-4 w-4 text-amber-400" />
              Appwrite Users
            </span>
            <Badge className="bg-amber-500/20 text-amber-200">
              {appwriteUsers.total} total
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {appwriteUsers.error && (
            <div className="mb-3 flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-950/30 p-3 text-xs text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <span>{appwriteUsers.error}</span>
            </div>
          )}

          {filteredAppwrite.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-400">
              No Appwrite users found.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-gray-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-950 text-gray-400">
                  <tr>
                    <th className="border-b border-gray-800 px-3 py-2.5">Name</th>
                    <th className="border-b border-gray-800 px-3 py-2.5">
                      Email
                    </th>
                    <th className="border-b border-gray-800 px-3 py-2.5">
                      User ID
                    </th>
                    <th className="border-b border-gray-800 px-3 py-2.5">
                      Status
                    </th>
                    <th className="border-b border-gray-800 px-3 py-2.5">
                      Verified
                    </th>
                    <th className="border-b border-gray-800 px-3 py-2.5">
                      Registered
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/80 text-gray-200">
                  {filteredAppwrite.map((u) => (
                    <tr key={u.$id} className="hover:bg-gray-800/50">
                      <td className="px-3 py-2.5 font-medium text-white">
                        {u.name || "Unnamed"}
                      </td>
                      <td className="px-3 py-2.5 font-mono">
                        {u.email || u.phone || "—"}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-gray-400">
                        {u.$id}
                      </td>
                      <td className="px-3 py-2.5">
                        <Badge
                          className={
                            u.status
                              ? "bg-emerald-500/20 text-emerald-200"
                              : "bg-red-500/20 text-red-200"
                          }
                        >
                          {u.status ? "Active" : "Disabled"}
                        </Badge>
                      </td>
                      <td className="px-3 py-2.5">
                        {u.emailVerification ? "Email Verified" : "Unverified"}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2.5 text-gray-400">
                        {u.registration
                          ? new Date(u.registration).toLocaleDateString()
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
