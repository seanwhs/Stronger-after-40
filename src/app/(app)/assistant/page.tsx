import { PageHeader, SectionCard } from "@/components/app/ui";
import { AssistantChat } from "@/components/app/assistant-chat";
import { requirePageUser } from "@/lib/auth";

export const metadata = { title: "AI Study Assistant" };
export const dynamic = "force-dynamic";

export default function AssistantPage() {
  void requirePageUser().catch(() => undefined);
  const configured = Boolean(
    process.env.AI_BASE_URL && process.env.AI_API_KEY && process.env.AI_MODEL,
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="AI Study Assistant"
        description="An optional study buddy for the academy material — explainers, examples and memory hooks. Fully optional: the app works without configuring any AI provider."
      />
      <AssistantChat providerConfigured={configured} />
      <SectionCard title="Safety rules" description="Built into the assistant's system prompt and enforced server-side.">
        <ul className="ml-5 list-disc space-y-1 text-sm text-muted-foreground">
          <li>Educational guidance only — it will not diagnose conditions or replace professional advice.</li>
          <li>Sharp, radiating or persistent pain → stop the activity and see a qualified clinician.</li>
          <li>Every message is rate-limited per user; conversation history stays in your account only.</li>
          <li>Providers are configured with server-side environment variables — no keys in browser code.</li>
        </ul>
      </SectionCard>
    </div>
  );
}
