import { PublicFooter, PublicHeader } from "@/components/public-chrome";

export const metadata = { title: "Terms of use" };

const SECTIONS = [
  {
    h: "Educational use only",
    p: [
      "Stronger After 40 provides fitness and nutrition education for generally healthy adults. It is not a medical device, does not diagnose conditions, and does not replace advice from a qualified clinician.",
      "Consult a physician or physical therapist before starting or modifying exercise if you have cardiovascular conditions, dizziness, recent surgery, or persistent joint pain.",
    ],
  },
  {
    h: "Your account",
    p: [
      "You are responsible for the accuracy of the data you enter and for keeping your credentials safe. Authentication is handled by Clerk under their terms.",
      "You may export or delete your personal data at any time from the app's Settings page.",
    ],
  },
  {
    h: "Acceptable use",
    p: [
      "Do not attempt to access other users' data, overload the service, or use the AI assistant (if enabled) to seek medical diagnosis. The assistant provides educational guidance only.",
    ],
  },
  {
    h: "Content licence",
    p: [
      "The platform's code is open source under the MIT licence; the embedded book and educational material retain their original attribution. See LICENSES.md in the repository for details.",
    ],
  },
  {
    h: "No warranty",
    p: [
      "The service is provided \u201Cas is\u201D without warranties of any kind. Results vary by individual; nothing here guarantees a specific health or fitness outcome.",
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight">Terms of use</h1>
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
