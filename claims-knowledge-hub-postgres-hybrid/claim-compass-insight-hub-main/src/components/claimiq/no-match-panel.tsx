import { SearchX } from "lucide-react";

import type { AnalysisResult } from "@/lib/claim-types";

export function NoMatchPanel({ result }: { result: AnalysisResult }) {
  return (
    <section
      aria-labelledby="no-match-title"
      className="overflow-hidden rounded-xl border bg-card shadow-card"
    >
      <div className="flex items-start gap-4 border-b bg-muted/60 px-5 py-5 sm:px-6">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <SearchX className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 id="no-match-title" className="text-lg font-semibold text-foreground">
            No sufficiently relevant historical claim found.
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            ClaimIQ compared this claim with {result.claimsCompared} historical claims. None reached
            the {result.threshold}% relevance threshold, so no precedent is suggested. A weak match
            is not shown as a match.
          </p>
        </div>
      </div>
      <div className="px-5 py-5 sm:px-6">
        <h4 className="text-sm font-semibold text-foreground">Why the available cases differ</h4>
        <ul className="mt-3 grid gap-3 lg:grid-cols-3">
          {result.closestCases.map((item) => (
            <li key={item.claimId} className="rounded-lg border border-dashed p-4">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-semibold text-foreground">{item.claimId}</span>
                <span className="text-xs font-medium text-muted-foreground tabular-nums">
                  {item.score}% similarity
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{item.summary}</p>
              <ul className="mt-3 list-disc space-y-1 pl-4 text-sm text-foreground">
                {item.reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <p className="mt-4 rounded-lg bg-brand-soft px-4 py-3 text-sm text-foreground">
          <span className="font-semibold">Recommended next step:</span> collect additional evidence
          for this claim. The checklist below lists what to gather first.
        </p>
      </div>
    </section>
  );
}
