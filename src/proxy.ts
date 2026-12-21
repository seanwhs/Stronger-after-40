// Clerk authentication middleware (Next.js 16 "proxy" convention; the older
// `middleware.ts` name is equivalent). clerkMiddleware attaches the verified
// session to every request; `auth.protect()` redirects unauthenticated
// visitors away from the app routes and returns 401 for their API calls.
// Public routes (landing, legal, docs assets) stay accessible signed-out.

import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isPublicRoute = createRouteMatcher([
  "/",
  "/product",
  "/privacy",
  "/terms",
  "/sign-in(.*)",
  "/sign-up(.*)",
]);

export default clerkMiddleware(async (auth, request) => {
  if (!isPublicRoute(request)) {
    await auth.protect();
  }
});

export const config = {
  // Run on everything except static assets and Next internals.
  matcher: ["/((?!_next|.*\\..*).*)", "/(api|trpc)(.*)"],
};
