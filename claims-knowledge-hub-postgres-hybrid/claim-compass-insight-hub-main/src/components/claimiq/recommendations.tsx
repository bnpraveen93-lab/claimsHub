import { ListChecks } from "lucide-react";

import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import type { Recommendation, Tone } from "@/lib/claim-types";
import { cn } from "@/lib/utils";

import { Panel, PanelHeader, ToneBadge } from "./primitives";
import { useClaimWorkspace } from "./workspace-context";

const PRIORITY_TONE: Record<Recommendation["priority"], Tone> = {
  High: "critical",
  Medium: "warning",
  Standard: "neutral",
};

export function Recommendations({ items }: { items: Recommendation[] }) {
  const { completedSteps, toggleStep } = useClaimWorkspace();
  const done = items.filter((item) => completedSteps.includes(item.id)).length;

  return (
    <Panel>
      <PanelHeader
        icon={ListChecks}
        title="Investigation recommendations"
        description="Tick each step as you complete it. This tracks your progress only."
        action={
          <div className="w-full sm:w-48">
            <p className="text-right text-xs font-medium text-muted-foreground tabular-nums">
              {done} of {items.length} completed
            </p>
            <Progress value={(done / items.length) * 100} className="mt-1.5 h-1.5" />
          </div>
        }
      />
      <ol className="divide-y">
        {items.map((item, index) => {
          const checked = completedSteps.includes(item.id);
          const id = `step-${item.id}`;
          return (
            <li key={item.id} className="flex items-start gap-3 px-5 py-4 sm:px-6">
              <Checkbox
                id={id}
                checked={checked}
                onCheckedChange={() => toggleStep(item.id)}
                className="mt-0.5"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <label
                    htmlFor={id}
                    className={cn(
                      "cursor-pointer text-sm font-semibold text-foreground",
                      checked && "text-muted-foreground line-through",
                    )}
                  >
                    {index + 1}. {item.title}
                  </label>
                  <ToneBadge tone={PRIORITY_TONE[item.priority]}>
                    {item.priority} priority
                  </ToneBadge>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  <span className="font-medium text-foreground">Why it matters: </span>
                  {item.why}
                </p>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {item.sources.length > 0 ? (
                    <>
                      Supported by{" "}
                      {item.sources.map((source) => (
                        <span
                          key={source}
                          className="mr-1.5 inline-block rounded border bg-muted px-1.5 py-0.5 font-mono text-foreground"
                        >
                          {source}
                        </span>
                      ))}
                    </>
                  ) : (
                    "Based on the submitted claim details. No historical document is cited."
                  )}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}
