import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { AuthNavActions } from "@/components/auth-nav-actions";

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground text-lg font-bold" aria-hidden>
            40+
          </span>
          <span className="text-lg tracking-tight">Stronger After 40</span>
        </Link>
        <nav className="hidden items-center gap-1 text-sm md:flex" aria-label="Main">
          <Button variant="ghost" asChild><Link href="/product">Product</Link></Button>
          <Button variant="ghost" asChild><Link href="/privacy">Privacy</Link></Button>
          <Button variant="ghost" asChild><Link href="/terms">Terms</Link></Button>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <AuthNavActions />
        </div>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t border-border/70 bg-muted/40">
      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-10 text-sm sm:px-6 md:grid-cols-3">
        <div>
          <p className="text-base font-semibold">Stronger After 40</p>
          <p className="mt-2 text-muted-foreground">
            Educational fitness content for adults 40+. This platform is not a medical
            device and does not provide medical advice, diagnosis or treatment.
          </p>
        </div>
        <div className="md:justify-self-center">
          <p className="font-medium">Platform</p>
          <ul className="mt-2 space-y-1 text-muted-foreground">
            <li><Link className="hover:underline" href="/product">Product overview</Link></li>
            <li><Link className="hover:underline" href="/privacy">Privacy policy</Link></li>
            <li><Link className="hover:underline" href="/terms">Terms of use</Link></li>
            <li><Link className="hover:underline" href="/sign-up">Create an account</Link></li>
          </ul>
        </div>
        <div className="md:justify-self-end">
          <p className="font-medium">Health &amp; safety</p>
          <p className="mt-2 text-muted-foreground">
            Consult a physician or physical therapist before starting or modifying exercise if you
            have cardiovascular conditions, dizziness, recent surgery, or persistent joint pain.
            Green = go, yellow = slow down or regress, red = stop.
          </p>
        </div>
      </div>
    </footer>
  );
}
