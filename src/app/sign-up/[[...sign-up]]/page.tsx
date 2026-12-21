import { SignUp } from "@clerk/nextjs";
import { PublicHeader } from "@/components/public-chrome";

export const metadata = { title: "Create your account" };

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-4 py-16">
        <h1 className="mb-6 text-2xl font-bold">Start stronger after 40</h1>
        <SignUp />
      </main>
    </div>
  );
}
