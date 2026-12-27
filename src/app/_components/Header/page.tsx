import { Button } from "@/components/ui/button";
import { UserButton } from "@clerk/nextjs";
import { Brain, History } from "lucide-react";
import Link from "next/link";


export default function Header() {
  return (
    <nav className="border-b border-gray-800 bg-transparent z-2 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <Link
            href="/dashboard"
            className="flex md:flex-row flex-col  items-center md:gap-2 gap-1 "
          >
            <div className="w-8 h-8 bg-gradient-to-r from-amber-200 to-amber-600 rounded-lg flex items-center justify-center">
              <Brain className="h-5 w-5 text-white" />
            </div>
            <span className="md:text-xl text-sm font-bold bg-gradient-to-r from-zinc-200 to-amber-600  bg-clip-text text-transparent">
              MindGATE
            </span>
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/past-tests">
              <Button
                variant="ghost"
                className="text-gray-300 hover:text-white hover:bg-gray-800"
              >
                <History className="h-4 w-4 mr-2 text-amber-400" />
                Past Tests
              </Button>
            </Link>
            <Button
              variant="ghost"
              className="text-gray-300 hover:text-white hover:bg-gray-800 hidden sm:inline-flex"
            >
              Pricing - <strong>FREE</strong>
            </Button>

            <UserButton />
          </div>
        </div>
      </div>
    </nav>
  );
}
