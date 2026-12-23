import { CircleSlash, OctagonAlert, TriangleAlert } from "lucide-react";

import type { ClaimMatch } from "@/lib/claim-types";

import { ToneBadge } from "./primitives";

export function WhyNotPanel({ matches }: { matches: ClaimMatch[] }) {
  const cautioned = matches
    .filter((match) => match.whyNot !== null)
    .toSorted((a, b) => Number(b.misleading) - Number(a.misleading));
  if (cautioned.length === 0) return null;

  return (
    <section
      aria-labelledby="why-not-title"
      className="overflow-hidden rounded-xl border-2 border-warning/60 bg-warning-soft/60 shadow-card"
    >
      <div className="flex items-start gap-3 border-b border-warning/40 bg-warning-soft px-5 py-4 sm:px-6">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-warning text-primary">
          <OctagonAlert className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 id="why-not-title" className="text-base font-semibold text-foreground sm:text-lg">
            Why this historical claim may NOT be a good precedent
          </h3>
          <p className="mt-0.5 text-sm text-warning-ink">
            A high similarity score is not proof of an equivalent case. Read these cautions before
            relying on any match.
          </p>
        </div>
      </div>
      <ul className="divide-y divide-warning/30">
        {cautioned.map((match) => (
          <li key={match.claim.id} className="space-y-3 px-5 py-4 sm:px-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-foreground">{match.claim.id}</span>
              <span className="text-sm text-muted-foreground tabular-nums">
                {match.score}% similarity
              </span>
              {match.misleading ? (
                <ToneBadge tone="warning" icon={TriangleAlert}>
                  Potentially misleading match
                </ToneBadge>
              ) : (
                <ToneBadge tone="neutral" icon={CircleSlash}>
                  Not a relevant match
                </ToneBadge>
              )}
            </div>
            <p className="text-sm leading-relaxed text-foreground">{match.whyNot}</p>
            <ul className="flex flex-wrap gap-1.5">
              {match.differences.map((difference) => (
                <li
                  key={difference}
                  className="rounded-md border border-warning/40 bg-card px-2 py-1 text-xs text-foreground"
                >
                  {difference}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </section>
  );
}
