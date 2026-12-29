import { Button } from "@/components/ui/button";
import { UserButton } from "@clerk/nextjs";
import { Brain, History, Trophy } from "lucide-react";
import Link from "next/link";

export default function Header() {
  return (
    <nav className="border-b border-gray-800 bg-transparent backdrop-blur-sm sticky top-0 z-50">
      <nav className="border-b border-gray-800 bg-transparent backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <Link
              href="/dashboard"
              className="flex md:flex-row flex-col items-center md:gap-2 gap-1"
            >
              <Link
                href="/dashboard"
                className="flex md:flex-row flex-col items-center md:gap-2 gap-1"
              >
                <div className="w-8 h-8 bg-gradient-to-r from-amber-200 to-amber-600 rounded-lg flex items-center justify-center">
                  <Brain className="h-5 w-5 text-white" />
                </div>
                <span className="md:text-xl text-sm font-bold bg-gradient-to-r from-zinc-200 to-amber-600 bg-clip-text text-transparent">
                  <span className="md:text-xl text-sm font-bold bg-gradient-to-r from-zinc-200 to-amber-600 bg-clip-text text-transparent">
                    MindGATE
                  </span>
              </Link>

              <div className="flex items-center gap-1 sm:gap-3">
                <Link href="/dashboard">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-gray-300 hover:text-white hover:bg-gray-800 hidden sm:inline-flex"
                  >
                    Dashboard
                  </Button>
                </Link>
                <Link href="/practice">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-gray-300 hover:text-white hover:bg-gray-800 hidden sm:inline-flex"
                  >
                    Practice
                  </Button>
                </Link>
                <Link href="/past-tests">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-gray-300 hover:text-white hover:bg-gray-800"
                  >
                    <History className="h-4 w-4 sm:mr-1.5 text-amber-400" />
                    <span className="hidden sm:inline">Past Tests</span>
                  </Button>
                </Link>
                <Link href="/leaderboard">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-amber-300 hover:text-amber-200 hover:bg-gray-800"
                  >
                    <Trophy className="h-4 w-4 sm:mr-1.5" />
                    <span className="hidden sm:inline">Leaderboard</span>
                  </Button>
                </Link>
                <UserButton />
              </div>
          </div>
        </div>
      </nav>
      );
}
