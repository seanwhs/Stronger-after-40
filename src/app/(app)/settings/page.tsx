import { PageHeader, SectionCard } from "@/components/app/ui";
import { DataExportButton, DeleteAccountButton, PreferencesForm } from "@/components/app/account-client";
import { requirePageUser, getPreferences } from "@/lib/auth";

export const metadata = { title: "Settings" };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { userId } = await requirePageUser();
  const prefs = await getPreferences(userId);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Settings"
        description="Appearance, week preferences, your data — all under your control."
      />

      <SectionCard title="Preferences">
        <PreferencesForm
          theme={prefs?.theme ?? "system"}
          weekStartsOn={prefs?.weekStartsOn ?? 1}
          aiAssistantEnabled={prefs?.aiAssistantEnabled ?? true}
        />
      </SectionCard>

      <SectionCard
        title="My data"
        description="Everything the database holds about you, in one downloadable JSON file."
      >
        <div className="flex flex-wrap gap-3">
          <DataExportButton />
          <DeleteAccountButton />
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Export is instant and safe. Deletion removes application data permanently; your sign-in
          account is managed separately by Clerk (account button → Manage account).
        </p>
      </SectionCard>

      <SectionCard title="About this platform" description="The stack behind Stronger After 40.">
        <ul className="ml-5 list-disc space-y-1 text-sm text-muted-foreground">
          <li>Next.js App Router + React 19 + TypeScript + Tailwind CSS + shadcn/ui</li>
          <li>Clerk for authentication · Neon PostgreSQL + Drizzle ORM for your data</li>
          <li>Content ported from the original Stronger After 40 book, workbook and website</li>
          <li>Open source — see the repository&apos;s LICENSES.md for dependency licences</li>
        </ul>
      </SectionCard>
    </div>
  );
}
