"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { saveAssessmentAction } from "@/lib/actions";

const EQUIPMENT_OPTIONS = [
  { value: "chair", label: "Sturdy chair (no wheels)" },
  { value: "wall", label: "Clear wall space" },
  { value: "towel", label: "Bath towel or yoga mat" },
  { value: "bottles", label: "Two 1-litre water bottles" },
  { value: "backpack", label: "Backpack with books" },
  { value: "band", label: "Resistance band (optional upgrade)" },
];

const GOAL_OPTIONS = [
  { value: "strength", label: "Get stronger for daily life" },
  { value: "mobility", label: "Improve mobility and flexibility" },
  { value: "balance", label: "Better balance and fall prevention" },
  { value: "energy", label: "More daytime energy" },
  { value: "fat-loss", label: "Reduce body fat" },
  { value: "sleep", label: "Sleep better" },
];

const DISCIPLINE_OPTIONS = [
  { value: "walking", label: "Walking" },
  { value: "jogging", label: "Jogging" },
  { value: "hiit", label: "Low-impact HIIT" },
  { value: "yoga", label: "Yoga / stretching" },
  { value: "kickboxing", label: "Kickboxing flow" },
];

const assessmentFormSchema = z.object({
  ageRange: z.enum(["40-49", "50-59", "60-69", "70+"]),
  heightCm: z.union([z.coerce.number().min(90).max(250), z.literal(""), z.undefined()]).optional(),
  weightKg: z.union([z.coerce.number().min(30).max(300), z.literal(""), z.undefined()]).optional(),
  sexAtBirth: z.enum(["female", "male", "intersex", "prefer-not-to-say"]),
  experienceLevel: z.enum(["new", "returning", "experienced"]),
  activityLevel: z.enum(["sedentary", "light", "moderate", "active"]),
  primaryGoals: z.array(z.string()).max(6),
  trainingDaysPerWeek: z.coerce.number().int().min(2).max(6),
  sessionMinutes: z.coerce.number().int().min(10).max(90),
  equipment: z.array(z.string()).max(10),
  preferredDisciplines: z.array(z.string()).max(9),
  limitations: z.string().max(2000),
  healthNotes: z.string().max(2000),
});
export type AssessmentFormValues = z.input<typeof assessmentFormSchema>;

const STEPS = ["About you", "Activity today", "Goals", "Schedule", "Equipment", "Considerations"] as const;

const STEP_FIELDS: (keyof AssessmentFormValues)[][] = [
  ["ageRange", "heightCm", "weightKg"],
  ["experienceLevel", "activityLevel"],
  ["primaryGoals"],
  ["trainingDaysPerWeek", "sessionMinutes"],
  ["equipment"],
  [],
];

function ChoiceCard({
  checked,
  id,
  title,
  hint,
  children,
}: {
  checked: boolean;
  id: string;
  title: string;
  hint?: string;
  children?: React.ReactNode;
}) {
  return (
    <FieldLabel
      htmlFor={id}
      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm font-normal has-[button[data-state=checked]]:border-primary ${
        checked ? "border-primary bg-primary/5" : "border-border/60"
      }`}
    >
      {children}
      <div>
        <span className="font-semibold">{title}</span>
        {hint ? <span className="block text-xs text-muted-foreground">{hint}</span> : null}
      </div>
    </FieldLabel>
  );
}

export function AssessmentForm({
  defaults,
  onboarding,
}: {
  defaults?: Partial<AssessmentFormValues>;
  onboarding?: boolean;
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm<AssessmentFormValues, unknown, z.output<typeof assessmentFormSchema>>({
    resolver: zodResolver(assessmentFormSchema),
    defaultValues: {
      ageRange: defaults?.ageRange ?? "50-59",
      heightCm: defaults?.heightCm ?? "",
      weightKg: defaults?.weightKg ?? "",
      sexAtBirth: defaults?.sexAtBirth ?? "prefer-not-to-say",
      experienceLevel: defaults?.experienceLevel ?? "new",
      activityLevel: defaults?.activityLevel ?? "light",
      primaryGoals: defaults?.primaryGoals ?? ["strength"],
      trainingDaysPerWeek: defaults?.trainingDaysPerWeek ?? 3,
      sessionMinutes: defaults?.sessionMinutes ?? 30,
      equipment: defaults?.equipment ?? ["chair", "wall", "towel", "bottles", "backpack"],
      preferredDisciplines: defaults?.preferredDisciplines ?? [],
      limitations: defaults?.limitations ?? "",
      healthNotes: defaults?.healthNotes ?? "",
    },
  });

  async function onSubmit(values: z.output<typeof assessmentFormSchema>) {
    setSubmitting(true);
    try {
      const result = await saveAssessmentAction(values);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(onboarding ? "Assessment saved — now generate your training plan!" : "Assessment updated.");
      router.push("/plan");
    } finally {
      setSubmitting(false);
    }
  }

  async function next() {
    const valid = await form.trigger(STEP_FIELDS[step]);
    if (valid) setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  const toggleIn = (list: string[], value: string, on: boolean) =>
    on ? [...list, value] : list.filter((v) => v !== value);

  return (
    <form onSubmit={form.handleSubmit(onSubmit)}>
      <FieldSet>
        <div className="flex items-center gap-3">
          <Progress value={((step + 1) / STEPS.length) * 100} className="flex-1" />
          <span className="whitespace-nowrap text-sm text-muted-foreground">
            Step {step + 1} of {STEPS.length}
          </span>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{STEPS[step]}</CardTitle>
            <CardDescription>
              {step === 0 && "Only used to shape guidance. You can edit this any time."}
              {step === 1 && "Honest answers make the plan kinder — not harder."}
              {step === 2 && "Pick what matters most; up to six."}
              {step === 3 && "Your plan will be built around these days."}
              {step === 4 && "The $0 kit covers everything — bands are optional."}
              {step === 5 && "Optional. This is not a medical questionnaire — general notes only."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <FieldGroup className="gap-5">
              {step === 0 && (
                <>
                  <Controller
                    control={form.control}
                    name="ageRange"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel>Age range</FieldLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="40-49">40–49</SelectItem>
                            <SelectItem value="50-59">50–59</SelectItem>
                            <SelectItem value="60-69">60–69</SelectItem>
                            <SelectItem value="70+">70+</SelectItem>
                          </SelectContent>
                        </Select>
                        {fieldState.error ? <FieldError>{fieldState.error.message}</FieldError> : null}
                      </Field>
                    )}
                  />
                  <div className="grid gap-5 sm:grid-cols-2">
                    <Controller
                      control={form.control}
                      name="heightCm"
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                          <FieldLabel>Height (cm) <span className="text-muted-foreground">(optional)</span></FieldLabel>
                          <Input type="number" inputMode="decimal" placeholder="170" {...field} value={field.value == null ? "" : String(field.value)} />
                          {fieldState.error ? <FieldError>{fieldState.error.message}</FieldError> : null}
                        </Field>
                      )}
                    />
                    <Controller
                      control={form.control}
                      name="weightKg"
                      render={({ field, fieldState }) => (
                        <Field data-invalid={fieldState.invalid}>
                          <FieldLabel>Weight (kg) <span className="text-muted-foreground">(optional)</span></FieldLabel>
                          <Input type="number" inputMode="decimal" placeholder="75" {...field} value={field.value == null ? "" : String(field.value)} />
                          {fieldState.error ? <FieldError>{fieldState.error.message}</FieldError> : null}
                        </Field>
                      )}
                    />
                  </div>
                  <Controller
                    control={form.control}
                    name="sexAtBirth"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>Sex at birth <span className="text-muted-foreground">(optional)</span></FieldLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger className="w-64"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="female">Female</SelectItem>
                            <SelectItem value="male">Male</SelectItem>
                            <SelectItem value="intersex">Intersex</SelectItem>
                            <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                          </SelectContent>
                        </Select>
                        <FieldDescription>Used only to shape general guidance ranges.</FieldDescription>
                      </Field>
                    )}
                  />
                </>
              )}

              {step === 1 && (
                <>
                  <Controller
                    control={form.control}
                    name="experienceLevel"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel>Exercise experience</FieldLabel>
                        <RadioGroup onValueChange={field.onChange} value={field.value} className="grid gap-2 sm:grid-cols-3">
                          {[
                            { value: "new", label: "New", hint: "First structured training" },
                            { value: "returning", label: "Returning", hint: "Trained before, took a break" },
                            { value: "experienced", label: "Experienced", hint: "Trained recently" },
                          ].map((opt) => (
                            <ChoiceCard key={opt.value} id={`exp-${opt.value}`} checked={field.value === opt.value} title={opt.label} hint={opt.hint}>
                              <RadioGroupItem id={`exp-${opt.value}`} value={opt.value} />
                            </ChoiceCard>
                          ))}
                        </RadioGroup>
                        {fieldState.error ? <FieldError>{fieldState.error.message}</FieldError> : null}
                      </Field>
                    )}
                  />
                  <Controller
                    control={form.control}
                    name="activityLevel"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel>Current activity level</FieldLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <SelectTrigger className="w-64"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="sedentary">Mostly sitting</SelectItem>
                            <SelectItem value="light">Some walking / light activity</SelectItem>
                            <SelectItem value="moderate">Active 2–3 times a week</SelectItem>
                            <SelectItem value="active">Active most days</SelectItem>
                          </SelectContent>
                        </Select>
                        {fieldState.error ? <FieldError>{fieldState.error.message}</FieldError> : null}
                      </Field>
                    )}
                  />
                </>
              )}

              {step === 2 && (
                <Controller
                  control={form.control}
                  name="primaryGoals"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel>Primary goals</FieldLabel>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {GOAL_OPTIONS.map((opt) => {
                          const checked = (field.value ?? []).includes(opt.value);
                          return (
                            <ChoiceCard key={opt.value} id={`goal-${opt.value}`} checked={checked} title={opt.label}>
                              <Checkbox
                                id={`goal-${opt.value}`}
                                checked={checked}
                                onCheckedChange={(v) => field.onChange(toggleIn(field.value ?? [], opt.value, v === true))}
                              />
                            </ChoiceCard>
                          );
                        })}
                      </div>
                      {fieldState.error ? <FieldError>{fieldState.error.message}</FieldError> : null}
                    </Field>
                  )}
                />
              )}

              {step === 3 && (
                <>
                  <Controller
                    control={form.control}
                    name="trainingDaysPerWeek"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel>Training days per week</FieldLabel>
                        <Select onValueChange={(v) => field.onChange(Number(v))} value={String(field.value)}>
                          <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {[2, 3, 4, 5, 6].map((n) => <SelectItem key={n} value={String(n)}>{n} days</SelectItem>)}
                          </SelectContent>
                        </Select>
                        <FieldDescription>Strength is scheduled on 2–3 of these, always non-consecutive.</FieldDescription>
                        {fieldState.error ? <FieldError>{fieldState.error.message}</FieldError> : null}
                      </Field>
                    )}
                  />
                  <Controller
                    control={form.control}
                    name="sessionMinutes"
                    render={({ field, fieldState }) => (
                      <Field data-invalid={fieldState.invalid}>
                        <FieldLabel>Minutes per session</FieldLabel>
                        <Select onValueChange={(v) => field.onChange(Number(v))} value={String(field.value)}>
                          <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {[10, 20, 30, 45, 60].map((n) => <SelectItem key={n} value={String(n)}>{n} minutes</SelectItem>)}
                          </SelectContent>
                        </Select>
                        {fieldState.error ? <FieldError>{fieldState.error.message}</FieldError> : null}
                      </Field>
                    )}
                  />
                </>
              )}

              {step === 4 && (
                <Controller
                  control={form.control}
                  name="equipment"
                  render={({ field, fieldState }) => (
                    <Field data-invalid={fieldState.invalid}>
                      <FieldLabel>Equipment you have at home</FieldLabel>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {EQUIPMENT_OPTIONS.map((opt) => {
                          const checked = (field.value ?? []).includes(opt.value);
                          return (
                            <ChoiceCard key={opt.value} id={`eq-${opt.value}`} checked={checked} title={opt.label}>
                              <Checkbox
                                id={`eq-${opt.value}`}
                                checked={checked}
                                onCheckedChange={(v) => field.onChange(toggleIn(field.value ?? [], opt.value, v === true))}
                              />
                            </ChoiceCard>
                          );
                        })}
                      </div>
                      {fieldState.error ? <FieldError>{fieldState.error.message}</FieldError> : null}
                    </Field>
                  )}
                />
              )}

              {step === 5 && (
                <>
                  <Controller
                    control={form.control}
                    name="preferredDisciplines"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>Preferred disciplines <span className="text-muted-foreground">(optional)</span></FieldLabel>
                        <div className="grid gap-2 sm:grid-cols-3">
                          {DISCIPLINE_OPTIONS.map((opt) => {
                            const checked = (field.value ?? []).includes(opt.value);
                            return (
                              <ChoiceCard key={opt.value} id={`pd-${opt.value}`} checked={checked} title={opt.label}>
                                <Checkbox
                                  id={`pd-${opt.value}`}
                                  checked={checked}
                                  onCheckedChange={(v) => field.onChange(toggleIn(field.value ?? [], opt.value, v === true))}
                                />
                              </ChoiceCard>
                            );
                          })}
                        </div>
                      </Field>
                    )}
                  />
                  <Controller
                    control={form.control}
                    name="limitations"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>Movement considerations <span className="text-muted-foreground">(optional)</span></FieldLabel>
                        <Textarea rows={4} placeholder="e.g. Right knee prefers shorter ranges; old shoulder injury — pressing overhead feels tight." {...field} />
                        <FieldDescription>
                          General notes used to favour regressions — not a medical questionnaire.
                        </FieldDescription>
                      </Field>
                    )}
                  />
                  <Controller
                    control={form.control}
                    name="healthNotes"
                    render={({ field }) => (
                      <Field>
                        <FieldLabel>Anything else? <span className="text-muted-foreground">(optional)</span></FieldLabel>
                        <Textarea rows={3} placeholder="Anything else your future self should remember." {...field} />
                      </Field>
                    )}
                  />
                  <p className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm text-muted-foreground">
                    Stronger After 40 is educational content, not a medical diagnostic tool. If you have
                    cardiovascular conditions, dizziness, recent surgery, or persistent joint pain, talk to a
                    physician or physical therapist first.
                  </p>
                </>
              )}
            </FieldGroup>
          </CardContent>
        </Card>

        <div className="flex items-center justify-between">
          <Button type="button" variant="outline" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
            Back
          </Button>
          {step < STEPS.length - 1 ? (
            <Button type="button" onClick={() => void next()}>Continue</Button>
          ) : (
            <Button type="submit" disabled={submitting}>
              {submitting ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Save className="mr-2 size-4" />}
              {onboarding ? "Save assessment" : "Update assessment"}
            </Button>
          )}
        </div>
      </FieldSet>
    </form>
  );
}
