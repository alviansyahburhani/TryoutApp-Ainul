import { NextRequest, NextResponse } from "next/server";
import { handlers } from "@/auth";
import { getClientIp, rateLimit } from "@/lib/rate-limit";

// Batasi endpoint login & callback: maks 10 request / menit / IP
async function guard(req: NextRequest) {
  const path = req.nextUrl.pathname;
  if (path.includes("/signin") || path.includes("/callback")) {
    const { success } = await rateLimit(`auth:${getClientIp(req.headers)}`, 10, 60);
    if (!success) {
      return NextResponse.redirect(new URL("/login?error=RateLimited", req.url));
    }
  }
  return null;
}

export async function GET(req: NextRequest) {
  return (await guard(req)) ?? handlers.GET(req);
}

export async function POST(req: NextRequest) {
  return (await guard(req)) ?? handlers.POST(req);
}
