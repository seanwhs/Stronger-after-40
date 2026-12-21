"use client";

import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import { useAuth } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";

/**
 * Auth-aware actions for the public header. Client-side `useAuth()` keeps the
 * landing pages statically prerenderable — the signed-out actions render as a
 * loading skeleton until Clerk's session state is loaded, then swap in.
 */
export function AuthNavActions() {
  const { isLoaded, isSignedIn } = useAuth();

  if (!isLoaded) {
    return <div className="h-9 w-40 animate-pulse rounded-lg bg-muted" aria-hidden />;
  }

  if (isSignedIn) {
    return (
      <>
        <Button asChild>
          <Link href="/dashboard">Open app</Link>
        </Button>
        <UserButton userProfileUrl="/profile" appearance={{ elements: { avatarBox: "size-9" } }} />
      </>
    );
  }

  return (
    <>
      <Button variant="ghost" asChild>
        <Link href="/sign-in">Sign in</Link>
      </Button>
      <Button asChild>
        <Link href="/sign-up">Get started</Link>
      </Button>
    </>
  );
}
