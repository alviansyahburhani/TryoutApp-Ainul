import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import authConfig from "./auth.config";

const { auth } = NextAuth(authConfig);

const AUTH_PAGES = ["/login", "/register", "/forgot-password", "/reset-password"];

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const user = req.auth?.user;

  const isAdminRoute = pathname.startsWith("/admin");
  const isProtected =
    isAdminRoute ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/onboarding");
  const isAuthPage = AUTH_PAGES.includes(pathname);

  // Belum login -> ke halaman login
  if (isProtected && !user) {
    const url = new URL("/login", req.nextUrl);
    url.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(url);
  }

  // Peserta mencoba buka /admin -> kembalikan ke dashboard
  if (isAdminRoute && user?.role !== "ADMIN") {
    return NextResponse.redirect(new URL("/dashboard", req.nextUrl));
  }

    // Sudah login tapi buka /login atau /register -> langsung ke dashboard
    if (isAuthPage && user) {
      return NextResponse.redirect(
        new URL(user.role === "ADMIN" ? "/admin" : "/dashboard", req.nextUrl),
      );
    }

    return NextResponse.next();
  });

export const config = {
  matcher: [
    "/admin/:path*",
    "/dashboard/:path*",
    "/onboarding/:path*",
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
  ],
};
