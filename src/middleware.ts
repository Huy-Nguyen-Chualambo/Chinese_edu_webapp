import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return updateSession(request);
}

// Only the routes that need a session (kept in sync with PROTECTED in lib/supabase/middleware.ts).
// Public pages (/, /privacy, /terms, /auth/*) skip the middleware entirely.
export const config = {
  matcher: [
    "/home/:path*", "/review/:path*", "/roadmap/:path*", "/words/:path*", "/practice/:path*", "/grammar/:path*",
    "/listening/:path*", "/exam/:path*", "/store/:path*", "/leaderboard/:path*", "/profile/:path*",
  ],
};
