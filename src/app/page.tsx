import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  ClipboardCheck,
  Dumbbell,
  HeartPulse,
  LineChart,
  Moon,
  ShieldCheck,
  UtensilsCrossed,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { PublicFooter, PublicHeader } from "@/components/public-chrome";
import { ACADEMIES } from "@/content/academies";
import { TRAFFIC_LIGHTS } from "@/lib/planner/types";

const PILLARS = [
  { icon: Dumbbell, title: "Strength, 2–3 days", body: "The Strength Six — squat, push, pull, hinge, core, single-leg — with a regression and a progression for every entry." },
  { icon: HeartPulse, title: "Cardio, ~150 min", body: "Walking as compound interest; jogging, zero-jump HIIT and kickboxing as the earned 20 percent." },
  { icon: LineChart, title: "Progress you can see", body: "Baseline tests, measurements and consistency charts — capability markers, not vanity metrics." },
  { icon: UtensilsCrossed, title: "Protein first", body: "1.2–1.6 g/kg daily, 25–40 g per meal. The hand method beats the spreadsheet." },
  { icon: Moon, title: "Recovery is training", body: "Sleep hygiene, hydration and deload weeks scheduled like sessions." },
  { icon: BookOpenCheck, title: "Six academies", body: "Eleven book chapters, eight workbook labs, videos, comics and quizzes — one vocabulary everywhere." },
];

const STEPS = [
  { n: 1, title: "Assess", body: "A guided, judgement-free fitness assessment builds your starting profile — experience, days, equipment, considerations." },
  { n: 2, title: "Get your plan", body: "The planner generates a 4, 8 or 12-week programme on the book's Mon/Thu/Sat pattern — then validates every week with the same rules as the original toolkit." },
  { n: 3, title: "Train & learn", body: "Guided workouts with videos, six learning academies, a protein tracker and recovery habits — all in one place." },
  { n: 4, title: "Grow for decades", body: "A 12-week journey with checkpoints and reflections turns the first quarter into a system you own." },
];

const FAQS = [
  {
    q: "Do I need equipment or a gym?",
    a: "No. The entire system works in a 6×6-foot Movement Zone with a sturdy chair, a wall, a towel, two water bottles and a backpack. Optional low-cost upgrades (a band, a mat, a roller) simply make loading easier.",
  },
  {
    q: "Is this medical advice?",
    a: "No. Everything here is educational content for generally healthy adults. Consult a physician or physical therapist before starting if you have cardiovascular conditions, dizziness, recent surgery, or persistent joint pain — and stop immediately on any red-light pain.",
  },
  {
    q: "What is the traffic-light rule?",
    a: "Green (muscle burn, deep stretch, comfortable effort) means continue. Yellow (end-range pinching, dry or grumpy joints) means reduce range, slow down or regress. Red (sharp, catching, radiating pain or swelling) means stop the movement immediately.",
  },
  {
    q: "Is my data private?",
    a: "Your training data is yours: it is stored under your account, never shared between users, exportable as JSON at any time, and deletable from Settings. See the privacy policy for details.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />
      <main className="flex-1">
        {/* Hero */}
        <section className="border-b border-border/60 bg-gradient-to-b from-accent/50 via-background to-background">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 md:grid-cols-2 md:py-24">
            <div>
              <Badge variant="secondary" className="mb-4">Educational fitness for adults 40+</Badge>
              <h1 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl">
                Your Personal Fitness &amp; Learning Companion
              </h1>
              <p className="mt-5 max-w-xl text-lg text-muted-foreground">
                Build a sustainable strength habit with personalised plans, guided workouts,
                protein-first nutrition, recovery habits and six structured learning academies —
                designed for bodies and schedules over 40.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button size="lg" asChild>
                  <Link href="/sign-up">Start your 12-week journey <ArrowRight className="ml-1 size-4" /></Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="/product">See what&apos;s inside</Link>
                </Button>
              </div>
              <ul className="mt-8 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                <li className="flex items-center gap-2"><ShieldCheck className="size-4 text-primary" /> Your data stays yours — export or delete anytime</li>
                <li className="flex items-center gap-2"><ClipboardCheck className="size-4 text-primary" /> Plans validated against the book&apos;s safety rules</li>
                <li className="flex items-center gap-2"><Dumbbell className="size-4 text-primary" /> Zero equipment required — a chair is the gym</li>
                <li className="flex items-center gap-2"><BookOpenCheck className="size-4 text-primary" /> Full books, labs, videos and comics included</li>
              </ul>
            </div>
            <div className="relative mx-auto w-full max-w-md">
              <Image
                src="/content/img/cover-main.png"
                alt="Stronger After 40 — The Complete No-Gym Edition, book cover art"
                width={800}
                height={800}
                priority
                className="w-full rounded-3xl border border-border/60 shadow-xl"
              />
            </div>
          </div>
        </section>

        {/* Pillars */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="text-3xl font-bold tracking-tight">The weekly blueprint, as pillars</h2>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Five movement pillars plus education, from the book&apos;s evidence-informed weekly
            targets for adults 40+. Small doses, every week, forever.
          </p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PILLARS.map((p) => (
              <Card key={p.title} className="bg-card/70">
                <CardHeader>
                  <p.icon className="size-6 text-primary" aria-hidden />
                  <CardTitle className="mt-2 text-xl">{p.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-muted-foreground">{p.body}</CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Traffic lights */}
        <section className="border-y border-border/60 bg-muted/40">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 md:grid-cols-2">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">Act on the colour, not your ego</h2>
              <p className="mt-3 text-muted-foreground">
                Every sensation mid-exercise sorts into three lights. The planner, the workouts and
                the academies all speak this one language.
              </p>
              <div className="mt-6 space-y-3">
                {TRAFFIC_LIGHTS.map((tl) => (
                  <Card
                    key={tl.light}
                    className="border-l-4"
                    style={{ borderLeftColor: tl.light === "green" ? "#3f9e6e" : tl.light === "yellow" ? "#d9a13b" : "#d95d4e" }}
                  >
                    <CardContent className="py-4">
                      <p className="font-semibold">{tl.label}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{tl.feelsLike}</p>
                      <p className="mt-1 text-sm font-medium">{tl.action}</p>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
            <Image
              src="/content/books/html/img/main-book-fig04.png"
              alt="Comic illustration of Kiko the trainee learning the traffic-light rule"
              width={640}
              height={480}
              className="w-full rounded-3xl border border-border/60"
            />
          </div>
        </section>

        {/* Academies */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">Six learning academies</h2>
              <p className="mt-3 max-w-2xl text-muted-foreground">
                The original book, workbook labs, videos, comics and stories — structured into
                courses with knowledge checks and progress tracking.
              </p>
            </div>
            <Button variant="outline" asChild className="hidden sm:inline-flex"><Link href="/academies">Browse academies</Link></Button>
          </div>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {ACADEMIES.map((a) => (
              <Card key={a.id} className="bg-card/70">
                <CardHeader>
                  <CardTitle className="text-xl">{a.title}</CardTitle>
                  <CardDescription>{a.tagline}</CardDescription>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground">
                  {a.courses.length} courses ·{" "}
                  {a.courses.reduce((n, c) => n + c.lessons.length, 0)} lessons · knowledge checks
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* Steps */}
        <section className="border-y border-border/60 bg-gradient-to-b from-background via-accent/30 to-background">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 className="text-3xl font-bold tracking-tight">How the journey works</h2>
            <div className="mt-10 grid gap-6 md:grid-cols-4">
              {STEPS.map((s) => (
                <div key={s.n} className="rounded-2xl border border-border/60 bg-card/60 p-5">
                  <span className="grid size-9 place-items-center rounded-full bg-primary font-bold text-primary-foreground">{s.n}</span>
                  <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{s.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
          <h2 className="text-3xl font-bold tracking-tight">Honest questions</h2>
          <Accordion type="single" collapsible className="mt-6">
            {FAQS.map((f, i) => (
              <AccordionItem key={i} value={`faq-${i}`}>
                <AccordionTrigger className="text-left text-base">{f.q}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <div className="rounded-3xl border border-primary/30 bg-primary/10 p-10 text-center">
            <h2 className="text-3xl font-bold tracking-tight">Start stronger this week</h2>
            <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
              Assessment → plan → first guided workout in about ten minutes. Free tiers for the
              whole stack; your account is yours.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button size="lg" asChild><Link href="/sign-up">Create your account</Link></Button>
              <Button size="lg" variant="outline" asChild><Link href="/sign-in">Sign in</Link></Button>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
