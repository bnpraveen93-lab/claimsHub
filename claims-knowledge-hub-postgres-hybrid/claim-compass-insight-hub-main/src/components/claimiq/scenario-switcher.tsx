import { CheckCircle2, CircleSlash, Loader2, PlayCircle, TriangleAlert } from "lucide-react";

import { DEMO_SCENARIOS } from "@/lib/claims-api";
import { cn } from "@/lib/utils";

import { useClaimWorkspace } from "./workspace-context";

const ICONS = [CheckCircle2, TriangleAlert, CircleSlash];

export function ScenarioSwitcher() {
  const { activeScenarioId, runScenario, isAnalyzing } = useClaimWorkspace();

  return (
    <section aria-labelledby="demo-scenarios-title" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="demo-scenarios-title" className="text-sm font-semibold text-foreground">
          Demo scenarios
        </h3>
        <p className="text-xs text-muted-foreground">
          One click loads the claim and runs the analysis.
        </p>
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {DEMO_SCENARIOS.map((scenario, index) => {
          const Icon = ICONS[index] ?? PlayCircle;
          const active = scenario.id === activeScenarioId;
          return (
            <button
              key={scenario.id}
              type="button"
              disabled={isAnalyzing}
              aria-pressed={active}
              onClick={() => runScenario(scenario.id)}
              className={cn(
                "group flex items-start gap-3 rounded-xl border bg-card p-4 text-left shadow-card transition-colors outline-hidden hover:border-brand/50 focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-wait disabled:opacity-70",
                active && "border-brand bg-brand-soft/50 ring-1 ring-brand",
              )}
            >
              <span
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground transition-colors group-hover:bg-brand-soft group-hover:text-brand",
                  active &&
                    "bg-brand text-brand-foreground group-hover:bg-brand group-hover:text-brand-foreground",
                )}
              >
                {active && isAnalyzing ? (
                  <Loader2 className="size-4.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Icon className="size-4.5" aria-hidden="true" />
                )}
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-medium text-muted-foreground">
                  Scenario {index + 1}
                </span>
                <span className="block text-sm font-semibold text-foreground">
                  {scenario.title}
                </span>
                <span className="mt-1 block text-xs text-muted-foreground">{scenario.summary}</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
