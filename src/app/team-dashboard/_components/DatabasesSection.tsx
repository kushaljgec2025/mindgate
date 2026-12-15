"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { AlertTriangle, Database, FolderKanban, Search, Table } from "lucide-react";
import type { OverviewCollection, OverviewDatabase } from "@/lib/overview-types";

interface DatabasesSectionProps {
  databases: OverviewDatabase[];
  error?: string;
}

function formatCellValue(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export default function DatabasesSection({
  databases,
  error,
}: DatabasesSectionProps) {
  const [selectedDbId, setSelectedDbId] = useState<string>(
    databases[0]?.$id ?? ""
  );
  const [selectedColId, setSelectedColId] = useState<string>(
    databases[0]?.collections[0]?.$id ?? ""
  );
  const [search, setSearch] = useState("");
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);

  useEffect(() => {
    if (databases.length === 0) {
      setSelectedDbId("");
      setSelectedColId("");
      return;
    }
    const db = databases.find((d) => d.$id === selectedDbId) ?? databases[0];
    if (db.$id !== selectedDbId) {
      setSelectedDbId(db.$id);
    }
    const col =
      db.collections.find((c) => c.$id === selectedColId) ?? db.collections[0];
    setSelectedColId(col?.$id ?? "");
  }, [databases, selectedDbId, selectedColId]);

  const activeDb = useMemo(
    () => databases.find((d) => d.$id === selectedDbId) ?? databases[0],
    [databases, selectedDbId]
  );

  const activeCollection: OverviewCollection | undefined = useMemo(
    () =>
      activeDb?.collections.find((c) => c.$id === selectedColId) ??
      activeDb?.collections[0],
    [activeDb, selectedColId]
  );

  const filteredDocuments = useMemo(() => {
    const docs = activeCollection?.documents ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return docs;
    return docs.filter((doc) =>
      JSON.stringify(doc).toLowerCase().includes(term)
    );
  }, [activeCollection, search]);

  const columns = useMemo(() => {
    if (!activeCollection) return [];
    const attrKeys = activeCollection.attributes
      .map((a) => a.key)
      .filter(Boolean);
    const docKeys = new Set<string>();
    for (const doc of activeCollection.documents.slice(0, 15)) {
      for (const key of Object.keys(doc)) {
        if (!key.startsWith("$")) docKeys.add(key);
      }
    }
    const orderedUserKeys = Array.from(
      new Set([...attrKeys, ...Array.from(docKeys)])
    );
    return ["$id", ...orderedUserKeys.slice(0, 7), "$createdAt"];
  }, [activeCollection]);

  const selectedDoc = useMemo(() => {
    if (!selectedDocId || !activeCollection) return null;
    return (
      activeCollection.documents.find((d) => d.$id === selectedDocId) ?? null
    );
  }, [activeCollection, selectedDocId]);

  return (
    <div className="space-y-4">
      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-amber-500/40 bg-amber-950/30 p-4 text-sm text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <div>
            <p className="font-medium">Appwrite Databases Notice</p>
            <p className="text-amber-200/80">{error}</p>
          </div>
        </div>
      )}

      {databases.length === 0 ? (
        <Card className="border-gray-700 bg-gray-900/80 text-gray-300">
          <CardContent className="p-8 text-center">
            No Appwrite databases found.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Database & Collection sidebar */}
          <Card className="border-gray-700 bg-gray-900/90 lg:col-span-4">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base text-white">
                <Database className="h-4 w-4 text-amber-400" />
                Databases & Collections
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {databases.map((db) => (
                <div
                  key={db.$id}
                  className="rounded-lg border border-gray-800 bg-gray-950/60 p-3"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDbId(db.$id);
                      setSelectedColId(db.collections[0]?.$id ?? "");
                      setSelectedDocId(null);
                    }}
                    className="flex w-full items-center justify-between text-left"
                  >
                    <div>
                      <p className="font-medium text-white">{db.name}</p>
                      <p className="font-mono text-xs text-gray-400">{db.$id}</p>
                    </div>
                    <Badge
                      variant="secondary"
                      className="bg-gray-800 text-gray-200"
                    >
                      {db.collections.length} cols
                    </Badge>
                  </button>

                  {db.error && (
                    <p className="mt-2 text-xs text-red-400">{db.error}</p>
                  )}

                  <div className="mt-3 space-y-1.5">
                    {db.collections.map((col) => {
                      const isActive =
                        activeDb?.$id === db.$id &&
                        activeCollection?.$id === col.$id;
                      return (
                        <button
                          key={col.$id}
                          type="button"
                          onClick={() => {
                            setSelectedDbId(db.$id);
                            setSelectedColId(col.$id);
                            setSelectedDocId(null);
                          }}
                          className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-sm transition ${
                            isActive
                              ? "border border-amber-500/50 bg-amber-500/15 text-amber-200"
                              : "border border-transparent text-gray-300 hover:bg-gray-800/80"
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <FolderKanban className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                            <div className="truncate">
                              <p className="truncate font-medium">{col.name}</p>
                              <p className="truncate font-mono text-[11px] text-gray-400">
                                {col.$id}
                              </p>
                            </div>
                          </div>
                          <Badge className="ml-2 shrink-0 bg-gray-800 text-xs text-gray-200">
                            {col.totalDocuments}
                          </Badge>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Documents Table */}
          <Card className="border-gray-700 bg-gray-900/90 lg:col-span-8">
            <CardHeader className="space-y-3 pb-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2 text-base text-white">
                    <Table className="h-4 w-4 text-amber-400" />
                    {activeCollection?.name ?? "Select a collection"}
                  </CardTitle>
                  {activeCollection && (
                    <p className="mt-1 font-mono text-xs text-gray-400">
                      Collection ID: {activeCollection.$id} • Showing{" "}
                      {filteredDocuments.length} of{" "}
                      {activeCollection.totalDocuments} entries
                    </p>
                  )}
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
                  <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter entries..."
                    className="border-gray-700 bg-gray-950 pl-8 text-sm text-white placeholder:text-gray-500"
                  />
                </div>
              </div>

              {activeCollection && activeCollection.attributes.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {activeCollection.attributes.map((attr) => (
                    <Badge
                      key={attr.key}
                      variant="outline"
                      className="border-gray-700 bg-gray-950 font-mono text-[11px] text-gray-300"
                    >
                      {attr.key}: {attr.type}
                      {attr.array ? "[]" : ""}
                      {attr.required ? "*" : ""}
                    </Badge>
                  ))}
                </div>
              )}
            </CardHeader>

            <CardContent className="space-y-4">
              {activeCollection?.error && (
                <div className="rounded-md border border-red-500/40 bg-red-950/30 p-3 text-xs text-red-200">
                  {activeCollection.error}
                </div>
              )}

              {!activeCollection || filteredDocuments.length === 0 ? (
                <div className="rounded-lg border border-gray-800 bg-gray-950/50 p-8 text-center text-sm text-gray-400">
                  No documents match this view.
                </div>
              ) : (
                <div className="overflow-x-auto rounded-lg border border-gray-800">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gray-950 text-gray-400">
                      <tr>
                        {columns.map((colKey) => (
                          <th
                            key={colKey}
                            className="whitespace-nowrap border-b border-gray-800 px-3 py-2.5 font-mono font-medium"
                          >
                            {colKey}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800/80 bg-gray-900/40 text-gray-200">
                      {filteredDocuments.map((doc) => {
                        const docId = String(doc.$id ?? Math.random());
                        const isSelected = selectedDocId === docId;
                        return (
                          <tr
                            key={docId}
                            onClick={() =>
                              setSelectedDocId(isSelected ? null : docId)
                            }
                            className={`cursor-pointer transition hover:bg-gray-800/70 ${
                              isSelected ? "bg-amber-500/10" : ""
                            }`}
                          >
                            {columns.map((colKey) => {
                              const rawVal = doc[colKey];
                              const display =
                                colKey === "$createdAt" &&
                                typeof rawVal === "string"
                                  ? new Date(rawVal).toLocaleString()
                                  : formatCellValue(rawVal);
                              return (
                                <td
                                  key={colKey}
                                  className="max-w-[220px] truncate whitespace-nowrap px-3 py-2 font-mono"
                                  title={display}
                                >
                                  {display}
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {selectedDoc && (
                <div className="rounded-lg border border-amber-500/30 bg-gray-950 p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-mono text-xs font-medium text-amber-300">
                      Selected Entry: {String(selectedDoc.$id ?? "")}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedDocId(null)}
                      className="text-xs text-gray-400 hover:text-white"
                    >
                      Close
                    </button>
                  </div>
                  <pre className="max-h-72 overflow-auto text-xs text-gray-200">
                    {JSON.stringify(selectedDoc, null, 2)}
                  </pre>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
