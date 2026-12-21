import { PageHeader, SectionCard } from "@/components/app/ui";
import { ProfileForm } from "@/components/app/account-client";
import { requirePageUser, getProfile } from "@/lib/auth";
import * as core from "@/lib/data/core";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = { title: "My Profile" };
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const { userId } = await requirePageUser();
  const profile = await getProfile(userId);
  const [assessment, plan, target] = await Promise.all([
    core.getLatestAssessment(userId),
    core.getActivePlan(userId),
    core.getProteinTarget(userId),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="My Profile"
        description="How you appear in the app and the snapshot your plan was built from."
      />

      <SectionCard title="Profile details">
        <ProfileForm
          displayName={profile?.displayName ?? ""}
          timezone={profile?.timezone ?? ""}
        />
      </SectionCard>

      <SectionCard title="Your current setup" description="From your latest assessment — update it on the Assessment page and regenerate the plan.">
        <Card>
          <CardContent className="py-4 text-sm">
            <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Experience</dt><dd className="font-medium">{assessment?.experienceLevel ?? "—"}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Activity level</dt><dd className="font-medium">{assessment?.activityLevel ?? "—"}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Training days</dt><dd className="font-medium">{assessment ? `${assessment.trainingDaysPerWeek}/week` : "—"}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Unit preference</dt><dd className="font-medium">{profile?.unitPreference ?? "metric"}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Active plan</dt><dd className="font-medium">{plan ? `${plan.durationWeeks}-week ${plan.trackLabel}` : "none"}</dd></div>
              <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Protein target</dt><dd className="font-medium">{target ? `${target.minGramsPerDay}–${target.maxGramsPerDay} g` : "not set"}</dd></div>
            </dl>
            {assessment?.limitations ? (
              <p className="mt-3 rounded-lg bg-muted/50 p-3 text-muted-foreground">
                Movement considerations: {assessment.limitations}
              </p>
            ) : null}
          </CardContent>
        </Card>
      </SectionCard>
    </div>
  );
}
