"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  BarChart3,
  Building2,
  CalendarDays,
  LayoutDashboard,
  LogOut,
  Settings,
  Users,
} from "lucide-react";
import type { ReactNode } from "react";

import { logoutAction } from "@/lib/actions/auth";
import { PageTransition } from "@/components/motion/PageTransition";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import type { Profile } from "@/lib/types/database";
import { cn } from "@/lib/utils/cn";

interface NavItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    title: "MAIN",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { label: "Ad Accounts", href: "/dashboard/ad-accounts", icon: Building2 },
    ],
  },
  {
    title: "LEAD MANAGEMENT",
    items: [
      { label: "Leads", href: "/dashboard/leads", icon: Users },
      { label: "Lead Analytics", href: "/dashboard/lead-analytics", icon: BarChart3 },
      { label: "Appointments", href: "/dashboard/appointments", icon: CalendarDays },
      {
        label: "Appointment Analytics",
        href: "/dashboard/appointment-analytics",
        icon: BarChart3,
      },
    ],
  },
  {
    title: "TOOLS",
    items: [
      { label: "Settings", href: "/dashboard/settings", icon: Settings },
      { label: "Activity", href: "/dashboard/activity", icon: Activity },
    ],
  },
];

function isActivePath(pathname: string, href: string): boolean {
  if (href === "/dashboard") {
    return pathname === "/dashboard";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

interface DashboardShellProps {
  children: ReactNode;
  profile: Profile | null;
}

export function DashboardShell({ children, profile }: DashboardShellProps) {
  const pathname = usePathname();

  const handleLogout = async () => {
    await logoutAction();
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="flex w-64 shrink-0 flex-col border-r border-border bg-card">
        <div className="border-b border-border px-6 py-5">
          <Link href="/dashboard" className="text-lg font-semibold tracking-tight text-primary">
            Aplanadora
          </Link>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
          {NAV_SECTIONS.map((section) => (
            <div key={section.title}>
              <p className="mb-2 px-3 text-[11px] font-semibold tracking-wider text-muted-foreground">
                {section.title}
              </p>
              <ul className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActivePath(pathname, item.href);

                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className={cn(
                          "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                          active
                            ? "bg-primary/15 text-primary"
                            : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="space-y-3 border-t border-border p-4">
          <div className="rounded-md border border-border bg-background px-3 py-3">
            <p className="truncate text-sm font-medium">
              {profile?.email ?? "User"}
            </p>
            {profile?.role && (
              <Badge variant="secondary" className="mt-2 capitalize">
                {profile.role}
              </Badge>
            )}
          </div>

          <Button
            variant="outline"
            className="w-full justify-start"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        <PageTransition className="flex-1 p-6 md:p-8">{children}</PageTransition>
      </main>
    </div>
  );
}
