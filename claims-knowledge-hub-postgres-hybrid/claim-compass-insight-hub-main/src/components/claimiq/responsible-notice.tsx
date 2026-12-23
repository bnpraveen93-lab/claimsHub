import { Database, FileSearch, ShieldCheck, Sparkles } from "lucide-react";

const REMINDERS = [
  { icon: Database, label: "Synthetic demo data" },
  { icon: Sparkles, label: "AI-generated findings require verification" },
  { icon: FileSearch, label: "Source references should be reviewed before action" },
];

export function ResponsibleNotice() {
  return (
    <aside
      aria-label="Human oversight notice"
      className="rounded-xl border border-brand/20 bg-brand-soft/60 px-4 py-3 sm:px-5"
    >
      <div className="flex items-start gap-3">
        <ShieldCheck className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />
        <div className="min-w-0 space-y-2">
          <p className="text-sm leading-relaxed text-foreground">
            ClaimIQ provides investigation assistance based on historical claim information. It does
            not determine coverage, approve claims or calculate final payments. All decisions remain
            with the authorized human adjuster.
          </p>
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {REMINDERS.map(({ icon: Icon, label }) => (
              <li
                key={label}
                className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"
              >
                <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </aside>
  );
}
