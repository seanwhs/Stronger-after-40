import { SignIn } from "@clerk/nextjs";
import { PublicHeader } from "@/components/public-chrome";

export const metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 py-16">
        <h1 className="mb-6 text-2xl font-bold">Welcome back</h1>
        <SignIn />
      </main>
    </div>
  );
}
