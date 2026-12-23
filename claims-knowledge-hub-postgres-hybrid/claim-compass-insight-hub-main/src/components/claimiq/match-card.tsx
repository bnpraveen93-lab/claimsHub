import {
  ArrowRightLeft,
  CheckCircle2,
  ChevronDown,
  CircleSlash,
  FileText,
  TriangleAlert,
} from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import type { ClaimMatch } from "@/lib/claim-types";
import { cn } from "@/lib/utils";

import { ToneBadge, formatDate } from "./primitives";
import { ScoreRing, type ScoreTone } from "./score-ring";
import { useClaimWorkspace } from "./workspace-context";

function Attribute({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium text-foreground">{value}</dd>
    </div>
  );
}

export function MatchCard({ match, rank }: { match: ClaimMatch; rank: number }) {
  const { compareWith } = useClaimWorkspace();
  const [open, setOpen] = useState(false);
  const { claim } = match;
  const irrelevant = match.role === "contrast";
  const scoreTone: ScoreTone = irrelevant ? "neutral" : match.misleading ? "warning" : "success";

  return (
    <article
      className={cn(
        "flex flex-col rounded-xl border bg-card shadow-card",
        match.misleading && "border-warning/60",
        irrelevant && "border-dashed",
      )}
    >
      <div className="flex items-start justify-between gap-3 p-5">
        <div className="min-w-0 space-y-2">
          <p className="text-xs font-medium text-muted-foreground">
            {irrelevant ? "Contrast case" : `Historical match ${rank}`}
          </p>
          <h4 className="text-lg font-semibold text-foreground">{claim.id}</h4>
          {irrelevant ? (
            <ToneBadge tone="neutral" icon={CircleSlash}>
              Not a relevant match
            </ToneBadge>
          ) : match.misleading ? (
            <ToneBadge tone="warning" icon={TriangleAlert}>
              Potentially misleading match
            </ToneBadge>
          ) : (
            <ToneBadge tone="success" icon={CheckCircle2}>
              {match.relevance === "strong" ? "Strong match" : "Relevant match"}
            </ToneBadge>
          )}
        </div>
        <ScoreRing score={match.score} tone={scoreTone} />
      </div>

      <div className="flex-1 space-y-4 px-5 pb-5">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          <Attribute
            label="Accident type"
            value={`${claim.accidentType} · ${claim.circumstance}`}
          />
          <Attribute label="Policy type" value={claim.policyType} />
          <Attribute label="Liability status" value={claim.liabilityStatus} />
          <Attribute label="Historical outcome" value={claim.outcome} />
        </dl>

        <div>
          <p className="text-xs text-muted-foreground">Damage description</p>
          <p className="mt-0.5 text-sm text-foreground">{claim.damageDescription}</p>
        </div>

        {match.similarities.length > 0 ? (
          <div>
            <p className="text-xs font-semibold text-success">Similarities</p>
            <ul className="mt-1.5 space-y-1">
              {match.similarities.map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm text-foreground">
                  <CheckCircle2
                    className="mt-0.5 size-4 shrink-0 text-success"
                    aria-hidden="true"
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {match.differences.length > 0 ? (
          <div>
            <p className="text-xs font-semibold text-warning-ink">Important differences</p>
            <ul className="mt-1.5 space-y-1">
              {match.differences.map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm text-foreground">
                  <TriangleAlert
                    className="mt-0.5 size-4 shrink-0 text-warning"
                    aria-hidden="true"
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div>
          <p className="text-xs text-muted-foreground">Evidence references</p>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {claim.evidence.map((doc) => (
              <li
                key={doc.ref}
                className="inline-flex items-center gap-1.5 rounded-md border bg-muted px-2 py-1 font-mono text-xs text-foreground"
              >
                <FileText className="size-3 text-muted-foreground" aria-hidden="true" />
                {doc.ref}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <Collapsible open={open} onOpenChange={setOpen} className="border-t">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3">
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="sm" className="-ml-2">
              <ChevronDown
                className={cn("transition-transform", open && "rotate-180")}
                aria-hidden="true"
              />
              {open ? "Hide details" : "Show details"}
            </Button>
          </CollapsibleTrigger>
          <Button variant="outline" size="sm" onClick={() => compareWith(claim.id)}>
            <ArrowRightLeft aria-hidden="true" />
            Compare
          </Button>
        </div>
        <CollapsibleContent className="space-y-4 border-t bg-muted/40 px-5 py-4">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
            <Attribute
              label="Date of loss"
              value={claim.dateOfLoss ? formatDate(claim.dateOfLoss) : "Date unknown"}
            />
            <Attribute label="Location" value={claim.location} />
            <Attribute label="Vehicle" value={claim.vehicle} />
            <Attribute
              label="Investigation length"
              value={
                claim.investigationDays === null
                  ? "In progress"
                  : `${claim.investigationDays} days`
              }
            />
          </dl>
          <div>
            <p className="text-xs text-muted-foreground">What happened in the investigation</p>
            <p className="mt-0.5 text-sm text-foreground">{claim.outcomeDetail}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">How the score was built</p>
            <ul className="mt-2 space-y-2">
              {match.factors.map((factor) => (
                <li key={factor.key}>
                  <div className="flex items-baseline justify-between gap-3 text-xs">
                    <span className="font-medium text-foreground">{factor.label}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {factor.earned} / {factor.weight}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-brand"
                      style={{ width: `${(factor.earned / factor.weight) * 100}%` }}
                    />
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{factor.note}</p>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">What each document shows</p>
            <ul className="mt-1.5 space-y-1.5">
              {claim.evidence.map((doc) => (
                <li key={doc.ref} className="text-sm text-foreground">
                  <span className="font-mono text-xs font-semibold">{doc.ref}</span>
                  <span className="text-muted-foreground"> · {doc.type}: </span>
                  {doc.finding}
                </li>
              ))}
            </ul>
          </div>
        </CollapsibleContent>
      </Collapsible>
    </article>
  );
}
