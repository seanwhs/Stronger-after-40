import Link from "next/link";
import {
  BookOpenCheck,
  CalendarCheck2,
  ClipboardList,
  Dumbbell,
  Home,
  LineChart,
  Library,
  Map as MapIcon,
  Moon,
  Salad,
  Settings,
  Sparkles,
  Trophy,
  UserRound,
} from "lucide-react";
import { UserButton } from "@clerk/nextjs";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeToggle } from "@/components/theme-toggle";
import { ensureProfile, requirePageUser } from "@/lib/auth";

const NAV = [
  {
    label: "Home",
    items: [
      { href: "/dashboard", title: "Dashboard", icon: Home },
      { href: "/journey", title: "12-Week Journey", icon: MapIcon },
    ],
  },
  {
    label: "Training",
    items: [
      { href: "/assessment", title: "My Fitness Assessment", icon: ClipboardList },
      { href: "/plan", title: "My Training Plan", icon: CalendarCheck2 },
      { href: "/workouts", title: "Workouts", icon: Dumbbell },
      { href: "/game", title: "FormForge 3D", icon: Trophy },
    ],
  },
  {
    label: "Body & fuel",
    items: [
      { href: "/progress", title: "Progress", icon: LineChart },
      { href: "/nutrition", title: "Nutrition & Protein", icon: Salad },
      { href: "/recovery", title: "Recovery", icon: Moon },
    ],
  },
  {
    label: "Learn",
    items: [
      { href: "/academies", title: "Learning Academies", icon: BookOpenCheck },
      { href: "/library", title: "Library", icon: Library },
      { href: "/assistant", title: "AI Study Assistant", icon: Sparkles },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/profile", title: "My Profile", icon: UserRound },
      { href: "/settings", title: "Settings", icon: Settings },
    ],
  },
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { userId, displayName } = await requirePageUser();
  await ensureProfile(userId, displayName);

  return (
    <TooltipProvider delayDuration={0}>
      <SidebarProvider>
        <Sidebar collapsible="icon" className="top-14 h-[calc(100svh-3.5rem)]">
          <SidebarHeader className="px-3 py-3">
            <Link href="/dashboard" className="flex items-center gap-2 overflow-hidden px-1">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground font-bold" aria-hidden>
                40+
              </span>
              <span className="text-base font-semibold whitespace-nowrap group-data-[collapsible=icon]:hidden">
                Stronger After 40
              </span>
            </Link>
          </SidebarHeader>
          <SidebarContent>
            {NAV.map((group) => (
              <SidebarGroup key={group.label}>
                <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {group.items.map((item) => (
                      <SidebarMenuItem key={item.href}>
                        <SidebarMenuButton asChild tooltip={item.title}>
                          <Link href={item.href}>
                            <item.icon className="size-4.5" />
                            <span>{item.title}</span>
                          </Link>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            ))}
          </SidebarContent>
          <SidebarFooter className="px-3 pb-3">
            <p className="px-1 text-xs text-muted-foreground group-data-[collapsible=icon]:hidden">
              Educational content, not medical advice.
            </p>
          </SidebarFooter>
        </Sidebar>
        <SidebarInset>
          <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-3 border-b border-border/70 bg-background/85 px-4 backdrop-blur">
            <div className="flex items-center gap-2">
              <SidebarTrigger aria-label="Toggle navigation" />
              <span className="text-sm text-muted-foreground">
                Welcome back{displayName ? `, ${displayName}` : ""}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <UserButton userProfileUrl="/profile" appearance={{ elements: { avatarBox: "size-8" } }} />
            </div>
          </header>
          <main className="flex-1 p-4 sm:p-6">{children}</main>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
