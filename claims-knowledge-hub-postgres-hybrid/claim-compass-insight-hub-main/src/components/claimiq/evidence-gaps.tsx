import { CheckCircle2, CircleDashed, FileWarning, FileX2, GitCompareArrows } from "lucide-react";

import type { AnalysisResult, EvidenceGap, Tone } from "@/lib/claim-types";
import { cn } from "@/lib/utils";

import { Panel, PanelHeader, ToneBadge } from "./primitives";

const STATUS: Record<
  EvidenceGap["status"],
  { tone: Tone; icon: typeof CheckCircle2; card: string }
> = {
  Available: { tone: "success", icon: CheckCircle2, card: "border-success/30 bg-success-soft/50" },
  Missing: { tone: "critical", icon: FileX2, card: "border-critical/30 bg-critical-soft/60" },
  "Not provided": { tone: "neutral", icon: CircleDashed, card: "border-dashed bg-muted/40" },
};

export function EvidenceGaps({ result }: { result: AnalysisResult }) {
  const missing = result.evidenceGaps.filter((gap) => gap.status === "Missing").length;

  return (
    <Panel className={cn(missing > 0 && "border-critical/30")}>
      <PanelHeader
        icon={FileWarning}
        title="Evidence gap detection"
        description="What is on file for this claim, what is missing, and what conflicts."
        action={
          missing > 0 ? (
            <ToneBadge tone="critical" icon={FileX2}>
              {missing} missing {missing === 1 ? "document" : "documents"}
            </ToneBadge>
          ) : (
            <ToneBadge tone="success" icon={CheckCircle2}>
              No required document missing
            </ToneBadge>
          )
        }
      />
      <div className="space-y-6 px-5 py-5 sm:px-6">
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {result.evidenceGaps.map((gap) => {
            const status = STATUS[gap.status];
            return (
              <li key={gap.type} className={cn("rounded-lg border p-4", status.card)}>
                <p className="text-sm font-semibold text-foreground">{gap.type}</p>
                <ToneBadge tone={status.tone} icon={status.icon} className="mt-2">
                  {gap.status}
                </ToneBadge>
                <p className="mt-2 text-xs text-muted-foreground">{gap.note}</p>
                {gap.precedentRefs.length > 0 ? (
                  <p className="mt-2 text-xs text-muted-foreground">
                    Present in:{" "}
                    <span className="font-mono text-foreground">
                      {gap.precedentRefs.join(", ")}
                    </span>
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-lg border p-4">
            <div className="flex items-center gap-2">
              <FileX2 className="size-4 text-critical" aria-hidden="true" />
              <h4 className="text-sm font-semibold text-foreground">Missing information</h4>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Something that should be on file but is not. It needs to be collected.
            </p>
            <ul className="mt-3 space-y-1.5 text-sm text-foreground">
              {result.evidenceGaps
                .filter((gap) => gap.status !== "Available")
                .map((gap) => (
                  <li key={gap.type} className="flex items-center justify-between gap-3">
                    <span>{gap.type}</span>
                    <span className="text-xs font-medium text-muted-foreground">{gap.status}</span>
                  </li>
                ))}
              {result.evidenceGaps.every((gap) => gap.status === "Available") ? (
                <li className="text-muted-foreground">All four evidence types are on file.</li>
              ) : null}
            </ul>
          </div>

          <div className="rounded-lg border border-warning/50 bg-warning-soft/40 p-4">
            <div className="flex items-center gap-2">
              <GitCompareArrows className="size-4 text-warning-ink" aria-hidden="true" />
              <h4 className="text-sm font-semibold text-foreground">Contradictory information</h4>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Two pieces of information that disagree. They need to be reconciled, not collected.
            </p>
            <div className="mt-3 space-y-3 text-sm">
              {result.contradictions.length === 0 ? (
                <p className="text-muted-foreground">
                  No contradictions detected in the submitted claim details.
                </p>
              ) : (
                <ul className="space-y-2">
                  {result.contradictions.map((item) => (
                    <li key={item.title}>
                      <p className="font-medium text-foreground">In this claim: {item.title}</p>
                      <p className="text-muted-foreground">{item.detail}</p>
                    </li>
                  ))}
                </ul>
              )}
              {result.precedentContradictions.length > 0 ? (
                <ul className="space-y-2 border-t border-warning/40 pt-3">
                  {result.precedentContradictions.map((item) => (
                    <li key={`${item.claimId}-${item.label}`}>
                      <p className="font-medium text-foreground">
                        In precedent {item.claimId}: {item.label}
                      </p>
                      <p className="text-muted-foreground">
                        {item.detail}
                        {item.ref ? (
                          <span className="ml-1 font-mono text-xs text-foreground">
                            {item.claimId} / {item.ref}
                          </span>
                        ) : null}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </Panel>
  );
}
