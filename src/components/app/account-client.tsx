"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Download, Loader2, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { updatePreferencesAction, updateProfileAction } from "@/lib/actions";
import { deleteAccountAction } from "@/lib/account-actions";

export function ProfileForm({ displayName, timezone }: { displayName: string; timezone: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState(displayName);
  const [tz, setTz] = useState(timezone);

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <Label htmlFor="p-name">Display name</Label>
        <Input id="p-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Mei" className="mt-1.5" />
      </div>
      <div>
        <Label htmlFor="p-tz">Timezone</Label>
        <Input id="p-tz" value={tz} onChange={(e) => setTz(e.target.value)} placeholder="Asia/Singapore" className="mt-1.5" />
      </div>
      <div className="sm:col-span-2">
        <Button
          onClick={() =>
            startTransition(async () => {
              const result = await updateProfileAction({ displayName: name || null, timezone: tz || null });
              if (!result.ok) {
                toast.error(result.error);
                return;
              }
              toast.success("Profile saved.");
              router.refresh();
            })
          }
          disabled={pending}
        >
          {pending ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Save className="mr-2 size-4" />}
          Save profile
        </Button>
        <p className="mt-2 text-xs text-muted-foreground">
          Email address and password are managed by Clerk — use the account button (top right) → Manage account.
        </p>
      </div>
    </div>
  );
}

export function PreferencesForm({
  theme,
  weekStartsOn,
  aiAssistantEnabled,
}: {
  theme: string;
  weekStartsOn: number;
  aiAssistantEnabled: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [prefs, setPrefs] = useState({ theme, weekStartsOn, aiAssistantEnabled });

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="pref-theme">Default theme</Label>
          <Select value={prefs.theme} onValueChange={(v) => setPrefs((p) => ({ ...p, theme: v }))}>
            <SelectTrigger id="pref-theme" className="mt-1.5"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="system">Follow system</SelectItem>
              <SelectItem value="light">Light</SelectItem>
              <SelectItem value="dark">Dark</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="pref-week">Week starts on</Label>
          <Select value={String(prefs.weekStartsOn)} onValueChange={(v) => setPrefs((p) => ({ ...p, weekStartsOn: Number(v) }))}>
            <SelectTrigger id="pref-week" className="mt-1.5"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="1">Monday</SelectItem>
              <SelectItem value="0">Sunday</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center gap-3 sm:col-span-2">
          <Switch
            id="pref-ai"
            checked={prefs.aiAssistantEnabled}
            onCheckedChange={(v) => setPrefs((p) => ({ ...p, aiAssistantEnabled: v }))}
          />
          <Label htmlFor="pref-ai" className="font-normal">
            AI educational assistant (only works when a provider is configured server-side)
          </Label>
        </div>
      </div>
      <Button
        onClick={() =>
          startTransition(async () => {
            const result = await updatePreferencesAction(prefs);
            if (!result.ok) {
              toast.error(result.error);
              return;
            }
            toast.success("Preferences saved.");
            router.refresh();
          })
        }
        disabled={pending}
      >
        {pending ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Save className="mr-2 size-4" />}
        Save preferences
      </Button>
    </div>
  );
}

export function DataExportButton() {
  return (
    <Button asChild variant="outline">
      <a href="/api/export" download>
        <Download className="mr-2 size-4" />
        Export my data (JSON)
      </a>
    </Button>
  );
}

export function DeleteAccountButton() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="destructive">
          <Trash2 className="mr-2 size-4" />
          Delete all my data
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete all application data?</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently removes your assessments, plans, workouts, progress, nutrition logs,
            habits, lesson progress, quiz attempts and journey data from the database. Your Clerk
            account keeps working until you delete it separately (account button → Manage account →
            Delete account). This cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            disabled={pending}
            onClick={(e) => {
              e.preventDefault();
              startTransition(async () => {
                const result = await deleteAccountAction();
                if (!result.ok) {
                  toast.error(result.error);
                  return;
                }
                router.replace("/");
                router.refresh();
              });
            }}
          >
            {pending ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}
            Yes, delete everything
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
