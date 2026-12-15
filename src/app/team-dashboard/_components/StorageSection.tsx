"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, FileArchive, HardDrive } from "lucide-react";
import type { OverviewBucket } from "@/lib/overview-types";

interface StorageSectionProps {
  buckets: OverviewBucket[];
  error?: string;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const idx = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  const value = bytes / Math.pow(1024, idx);
  return `${value.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

export default function StorageSection({
  buckets,
  error,
}: StorageSectionProps) {
  return (
    <div className="space-y-4">
      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-amber-500/40 bg-amber-950/30 p-4 text-sm text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <p className="font-medium">Appwrite Storage Notice</p>
            <p className="text-amber-200/80">{error}</p>
          </div>
        </div>
      )}

      {buckets.length === 0 ? (
        <Card className="border-gray-700 bg-gray-900/80 text-gray-300">
          <CardContent className="p-8 text-center">
            No Appwrite storage buckets found.
          </CardContent>
        </Card>
      ) : (
        buckets.map((bucket) => (
          <Card key={bucket.$id} className="border-gray-700 bg-gray-900/90">
            <CardHeader className="pb-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base text-white">
                    <HardDrive className="h-4 w-4 text-purple-400" />
                    {bucket.name}
                  </CardTitle>
                  <p className="mt-1 font-mono text-xs text-gray-400">
                    Bucket ID: {bucket.$id}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className="bg-purple-500/20 text-purple-200">
                    {bucket.totalFiles} files
                  </Badge>
                  <Badge
                    className={
                      bucket.enabled
                        ? "bg-emerald-500/20 text-emerald-200"
                        : "bg-gray-800 text-gray-300"
                    }
                  >
                    {bucket.enabled ? "Enabled" : "Disabled"}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {bucket.error && (
                <p className="mb-3 text-xs text-red-400">{bucket.error}</p>
              )}

              {bucket.files.length === 0 ? (
                <p className="py-4 text-center text-sm text-gray-400">
                  This bucket has no files yet.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-gray-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-950 text-gray-400">
                      <tr>
                        <th className="border-b border-gray-800 px-3 py-2.5">
                          File Name
                        </th>
                        <th className="border-b border-gray-800 px-3 py-2.5">
                          MIME Type
                        </th>
                        <th className="border-b border-gray-800 px-3 py-2.5">
                          Size
                        </th>
                        <th className="border-b border-gray-800 px-3 py-2.5">
                          File ID
                        </th>
                        <th className="border-b border-gray-800 px-3 py-2.5">
                          Uploaded
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800/80 text-gray-200">
                      {bucket.files.map((file) => (
                        <tr key={file.$id} className="hover:bg-gray-800/50">
                          <td className="flex items-center gap-2 px-3 py-2.5 font-medium text-white">
                            <FileArchive className="h-3.5 w-3.5 shrink-0 text-purple-400" />
                            <span>{file.name}</span>
                          </td>
                          <td className="px-3 py-2.5 font-mono text-gray-300">
                            {file.mimeType}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 font-mono">
                            {formatBytes(file.sizeOriginal)}
                          </td>
                          <td className="px-3 py-2.5 font-mono text-gray-400">
                            {file.$id}
                          </td>
                          <td className="whitespace-nowrap px-3 py-2.5 text-gray-400">
                            {file.$createdAt
                              ? new Date(file.$createdAt).toLocaleString()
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
        ))
      )}
    </div>
  );
}
