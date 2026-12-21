import { PageHeader } from "@/components/app/ui";
import { AssessmentForm } from "@/components/app/assessment-form";
import { requirePageUser } from "@/lib/auth";
import * as core from "@/lib/data/core";
import { SectionCard } from "@/components/app/ui";

export const metadata = { title: "My Fitness Assessment" };
export const dynamic = "force-dynamic";

export default async function AssessmentPage() {
  const { userId } = await requirePageUser();
  const assessment = await core.getLatestAssessment(userId);
  const onboarding = !assessment;

  const defaults = assessment
    ? {
        ageRange: assessment.ageRange as "40-49",
        heightCm: assessment.heightCm != null ? Number(assessment.heightCm) : (""),
        weightKg: assessment.weightKg != null ? Number(assessment.weightKg) : (""),
        sexAtBirth: (assessment.sexAtBirth ?? "prefer-not-to-say") as "prefer-not-to-say",
        experienceLevel: assessment.experienceLevel as "new",
        activityLevel: assessment.activityLevel as "light",
        primaryGoals: assessment.primaryGoals,
        trainingDaysPerWeek: assessment.trainingDaysPerWeek,
        sessionMinutes: assessment.sessionMinutes,
        equipment: assessment.equipment,
        preferredDisciplines: assessment.preferredDisciplines,
        limitations: assessment.limitations ?? "",
        healthNotes: assessment.healthNotes ?? "",
      }
    : undefined;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="My Fitness Assessment"
        description="A guided, judgement-free starting profile. Everything here is editable later — your plan and protein target grow from these answers."
      />
      <SectionCard
        title="How this works"
        description="Six short steps. Sensitive or health-related questions are optional. Stronger After 40 is educational content — not a medical diagnostic tool."
      >
        <ul className="ml-5 list-disc space-y-1 text-sm text-muted-foreground">
          <li>Answers shape your training plan: experience → track, days → schedule, equipment → exercise variants.</li>
          <li>Generated programmes are general fitness guidance, not medical prescriptions.</li>
          <li>You can retake or fine-tune the assessment at any time and regenerate the plan.</li>
        </ul>
      </SectionCard>
      <AssessmentForm defaults={defaults} onboarding={onboarding} />
    </div>
  );
}
