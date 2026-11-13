import { Link } from "@tanstack/react-router";
import { BarChart3, CalendarDays, Flame, Settings } from "lucide-react";
import type { ReactNode } from "react";
import { OfflineSync } from "./OfflineSync";

const tabs = [
  { to: "/", label: "Dnes", icon: Flame },
  { to: "/kalendar", label: "Kalendář", icon: CalendarDays },
  { to: "/statistiky", label: "Statistiky", icon: BarChart3 },
  { to: "/nastaveni", label: "Nastavení", icon: Settings },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-screen max-w-lg flex-col">
      <main className="flex-1 px-4 pb-28 pt-6"><OfflineSync />{children}</main>
      <nav
        aria-label="Hlavní navigace"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <ul className="mx-auto grid max-w-lg grid-cols-4">
          {tabs.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <Link
                to={to}
                aria-label={label}
                data-testid={`tab-${to}`}
                activeOptions={{ exact: true }}
                className="flex flex-col items-center gap-1 py-3 text-xs text-muted-foreground transition-colors data-[status=active]:text-flame"
              >
                <Icon className="h-6 w-6" />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

export function PageTitle({ children }: { children: ReactNode }) {
  return <h1 className="mb-5 font-display text-3xl font-extrabold tracking-tight">{children}</h1>;
}
