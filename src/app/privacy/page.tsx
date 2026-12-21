import { PublicFooter, PublicHeader } from "@/components/public-chrome";

export const metadata = { title: "Privacy policy" };

const SECTIONS = [
  {
    h: "What we collect",
    p: [
      "An account record (email address and name, managed by Clerk) so you can sign in.",
      "The fitness data you choose to enter: assessment answers, goals, training plans, workout completions, progress measurements, protein and habit logs, lesson progress, quiz attempts and journey reflections.",
    ],
  },
  {
    h: "What we do not collect",
    p: [
      "No advertising trackers, no third-party analytics scripts, no sale of data.",
      "The optional AI assistant stores only the conversation text you send; it is disabled unless an AI provider is configured.",
    ],
  },
  {
    h: "Where data lives",
    p: [
      "Identity and authentication are handled by Clerk (clerk.com). Application data is stored in a Neon PostgreSQL database with per-user row ownership: every query is scoped to your verified user id, so accounts cannot read each other's records.",
      "The deployment (Vercel) may process standard request logs for security and reliability.",
    ],
  },
  {
    h: "Your rights",
    p: [
      "Export: Settings → My data → Export as JSON downloads every record the database holds about you.",
      "Delete: Settings → Danger zone deletes all application data. Delete your Clerk account from your profile page to remove your identity completely.",
    ],
  },
  {
    h: "Health information",
    p: [
      "The assessment includes optional health-related questions (for example, exercise limitations). Answers are used only to tailor your plan and are never used for medical diagnosis.",
      "This platform is not a medical device and does not provide medical advice, diagnosis or treatment.",
    ],
  },
  {
    h: "Contact",
    p: [
      "This is an open-source project. If you self-host it, the operator of your deployment is the data controller — see the repository's SECURITY.md for the architecture details.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight">Privacy policy</h1>
        <p className="mt-3 text-muted-foreground">Last updated: 21 December 2026</p>
        <div className="mt-10 space-y-8">
          {SECTIONS.map((s) => (
            <section key={s.h}>
              <h2 className="text-xl font-semibold">{s.h}</h2>
              {s.p.map((para, i) => (
                <p key={i} className="mt-2 text-muted-foreground">{para}</p>
              ))}
            </section>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
