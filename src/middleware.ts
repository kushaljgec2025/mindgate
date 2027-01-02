import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Protected Routes
// This middleware will protect all routes that match the provided patterns
const isPrivateRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/complete-profile(.*)",
  "/profile(.*)",
  "/practice(.*)",
  "/quiz(.*)",
  "/past-tests(.*)",
  "/leaderboard(.*)",
  "/team-dashboard(.*)",
  "/api/profile(.*)",
  "/api/generate(.*)",
  "/api/quiz(.*)",
  "/api/leaderboard(.*)",
  "/api/stats(.*)",
  "/api/team-overview(.*)",
  "/api/test-attempts(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  if (isPrivateRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
