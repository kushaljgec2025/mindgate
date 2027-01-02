"use client";

import { UserButton } from "@clerk/nextjs";
import {
  Brain,
  History,
  LayoutDashboard,
  Sparkles,
  Trophy,
  User,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    match: (path: string) => path === "/dashboard",
  },
  {
    href: "/practice",
    label: "Practice",
    icon: Sparkles,
    match: (path: string) =>
      path.startsWith("/practice") || path.startsWith("/quiz"),
  },
  {
    href: "/past-tests",
    label: "Past Tests",
    icon: History,
    match: (path: string) => path.startsWith("/past-tests"),
  },
  {
    href: "/leaderboard",
    label: "Leaderboard",
    icon: Trophy,
    match: (path: string) => path.startsWith("/leaderboard"),
  },
  {
    href: "/profile",
    label: "Profile",
    icon: User,
    match: (path: string) =>
      path.startsWith("/profile") || path.startsWith("/complete-profile"),
  },
] as const;

export default function Header() {
  const pathname = usePathname() || "";

  return (
    <nav className="sticky top-0 z-50 bg-transparent pointer-events-none">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 gap-2">
          <Link
            href="/dashboard"
            className="pointer-events-auto flex items-center gap-2 shrink-0"
          >
            <div className="w-8 h-8 bg-gradient-to-r from-orange-400 to-amber-600 rounded-lg flex items-center justify-center shadow-sm shadow-orange-500/30">
              <Brain className="h-5 w-5 text-white" />
            </div>
            <span className="hidden sm:inline text-lg md:text-xl font-bold bg-gradient-to-r from-zinc-100 to-orange-500 bg-clip-text text-transparent">
              MindGATE
            </span>
          </Link>

          <div className="pointer-events-auto flex items-center gap-2 sm:gap-3">
            <div
              role="navigation"
              aria-label="Primary navigation"
              className="flex items-center gap-1 rounded-xl border border-white/[0.1] bg-gray-950/70 p-1 backdrop-blur-md shadow-[0_8px_28px_-6px_rgba(0,0,0,0.75)]"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = item.match(pathname);
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`group relative inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border px-2.5 sm:px-3 text-sm font-medium whitespace-nowrap transition-colors duration-200 ${
                      isActive
                        ? "border-orange-400/50 bg-orange-500/20 text-white backdrop-blur-md shadow-[0_0_20px_-4px_rgba(249,115,22,0.6),inset_0_1px_0_rgba(255,255,255,0.18)]"
                        : "border-transparent text-gray-300 hover:border-orange-400/25 hover:bg-orange-500/10 hover:text-white hover:backdrop-blur-md"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 transition-colors duration-200 ${
                        isActive
                          ? "text-orange-400"
                          : "text-gray-400 group-hover:text-orange-400"
                      }`}
                    />
                    <span className="hidden md:inline">{item.label}</span>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-2.5 -bottom-px h-[2px] rounded-full bg-orange-400 shadow-[0_0_8px_rgba(251,146,60,0.9)]"
                      />
                    )}
                  </Link>
                );
              })}
            </div>

            <div className="shrink-0 flex items-center">
              <div className="rounded-full bg-gradient-to-r from-orange-400 to-amber-600 p-[2px] shadow-[0_0_18px_-3px_rgba(249,115,22,0.75)] transition-shadow duration-200 hover:shadow-[0_0_22px_0px_rgba(249,115,22,0.9)]">
                <div className="flex items-center justify-center rounded-full bg-gray-950/90 p-[2px] backdrop-blur-md">
                  <UserButton
                    appearance={{
                      elements: {
                        userButtonAvatarBox: "w-8 h-8 rounded-full",
                        userButtonTrigger:
                          "rounded-full focus:shadow-none focus:outline-none focus:ring-2 focus:ring-orange-400/60",
                      },
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
