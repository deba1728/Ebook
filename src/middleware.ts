// Next.js middleware — route protection & role-based access control
import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

export default auth((req) => {
  const { nextUrl } = req;
  const isLoggedIn = !!req.auth;
  const userRole = req.auth?.user?.role;

  const isApiRoute = nextUrl.pathname.startsWith("/api");
  const isAuthRoute =
    nextUrl.pathname.startsWith("/login") ||
    nextUrl.pathname.startsWith("/register");
  const isAdminRoute = nextUrl.pathname.startsWith("/admin");
  const isStudentRoute = nextUrl.pathname.startsWith("/student");
  const isProviderRoute = nextUrl.pathname.startsWith("/provider");

  // Public API routes that don't require auth
  const publicApiRoutes = [
    "/api/auth",
    "/api/books",       // GET is public for search
    "/api/categories",  // GET is public for filters
    "/api/cron",        // Uses own bearer token auth
  ];

  // Allow public API routes (auth will be checked inside handler for write ops)
  if (isApiRoute) {
    const isPublic = publicApiRoutes.some((route) =>
      nextUrl.pathname.startsWith(route)
    );
    if (isPublic) return NextResponse.next();

    // Non-public API routes require authentication
    if (!isLoggedIn) {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }
    return NextResponse.next();
  }

  // Auth pages — redirect logged-in users to their dashboard
  if (isAuthRoute) {
    if (isLoggedIn) {
      let redirectUrl = "/student";
      if (userRole === "ADMIN" || userRole === "LIBRARIAN") redirectUrl = "/admin";
      if (userRole === "PROVIDER") redirectUrl = "/provider";

      return NextResponse.redirect(new URL(redirectUrl, nextUrl));
    }
    return NextResponse.next();
  }

  // Protected admin routes
  if (isAdminRoute) {
    if (!isLoggedIn) {
      return NextResponse.redirect(new URL("/login", nextUrl));
    }
    if (userRole !== "ADMIN" && userRole !== "LIBRARIAN") {
      let fallback = "/student";
      if (userRole === "PROVIDER") fallback = "/provider";
      return NextResponse.redirect(new URL(fallback, nextUrl));
    }
    return NextResponse.next();
  }

  // Protected provider routes
  if (isProviderRoute) {
    if (!isLoggedIn) {
      return NextResponse.redirect(new URL("/login", nextUrl));
    }
    if (userRole !== "PROVIDER") {
      const fallback = (userRole === "ADMIN" || userRole === "LIBRARIAN") ? "/admin" : "/student";
      return NextResponse.redirect(new URL(fallback, nextUrl));
    }
    return NextResponse.next();
  }

  // Protected student routes
  if (isStudentRoute) {
    if (!isLoggedIn) {
      return NextResponse.redirect(new URL("/login", nextUrl));
    }
    if (userRole !== "STUDENT") {
      let fallback = "/student";
      if (userRole === "ADMIN" || userRole === "LIBRARIAN") fallback = "/admin";
      if (userRole === "PROVIDER") fallback = "/provider";
      return NextResponse.redirect(new URL(fallback, nextUrl));
    }
    return NextResponse.next();
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    // Match all paths except Next.js internals and static files
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
  ],
};
