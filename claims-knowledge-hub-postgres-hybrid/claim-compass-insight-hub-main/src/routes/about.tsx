import { Link, createFileRoute } from "@tanstack/react-router";
import { Ban, Calculator, CheckCircle2, PlugZap, ShieldCheck, Target } from "lucide-react";

import { PageIntro, Panel, PanelHeader } from "@/components/claimiq/primitives";
import { Button } from "@/components/ui/button";
import { RELEVANCE_THRESHOLD, SCORING_WEIGHTS } from "@/lib/analysis-engine";
import { isUsingMockData } from "@/lib/claims-api";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About ClaimIQ | AI-Powered Insurance Claims Intelligence" },
      {
        name: "description",
        content:
          "What ClaimIQ does for insurance adjusters, how historical claims are matched, and what it deliberately never decides.",
      },
      { property: "og:title", content: "About ClaimIQ" },
      {
        property: "og:description",
        content:
          "An investigation assistant for adjusters: explainable matching, evidence traceability and human decisions.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: About,
});

const HELPS = [
  "Find similar historical insurance claims.",
  "Compare similarities and differences between claims.",
  "Identify missing or contradictory evidence.",
  "Understand historical investigation outcomes.",
  "Receive evidence-backed investigation recommendations.",
];

const NEVER = [
  "Approve or reject a claim.",
  "Determine coverage under a policy.",
  "Calculate or suggest a payment.",
  "Cite a document that is not on a historical claim.",
  "Present a weak match as a precedent.",
];

const FACTORS = [
  { label: "Accident type", weight: SCORING_WEIGHTS.accidentType, note: "Same cause of loss" },
  {
    label: "Vehicle damage",
    weight: SCORING_WEIGHTS.damage,
    note: "Share of damaged parts in common",
  },
  { label: "Policy type", weight: SCORING_WEIGHTS.policy, note: "Same type of policy" },
  {
    label: "Circumstances",
    weight: SCORING_WEIGHTS.circumstance,
    note: "For example front-end impact",
  },
  { label: "Liability status", weight: SCORING_WEIGHTS.liability, note: "Same liability position" },
  { label: "Location", weight: SCORING_WEIGHTS.location, note: "Same city, when stated" },
];

function About() {
  return (
    <div className="space-y-6">
      <PageIntro
        title="About ClaimIQ"
        description="ClaimIQ is a claims intelligence assistant for insurance adjusters. It finds comparable historical claims, explains how they compare, and shows what evidence is still needed."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel>
          <PanelHeader icon={Target} title="What ClaimIQ helps adjusters do" />
          <ul className="space-y-3 px-5 py-5 sm:px-6">
            {HELPS.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-foreground">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </Panel>
        <Panel>
          <PanelHeader
            icon={ShieldCheck}
            title="What ClaimIQ never does"
            description="Final decisions remain with the authorized human adjuster."
          />
          <ul className="space-y-3 px-5 py-5 sm:px-6">
            {NEVER.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-foreground">
                <Ban className="mt-0.5 size-4 shrink-0 text-critical" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel>
        <PanelHeader
          icon={Calculator}
          title="How similarity is scored"
          description={`Each historical claim earns points out of 100. Claims below ${RELEVANCE_THRESHOLD}% are never presented as precedents.`}
        />
        <ul className="grid gap-x-8 gap-y-4 px-5 py-5 sm:px-6 md:grid-cols-2">
          {FACTORS.map((factor) => (
            <li key={factor.label}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-medium text-foreground">{factor.label}</span>
                <span className="tabular-nums text-muted-foreground">{factor.weight} points</span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-brand"
                  style={{ width: `${factor.weight}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{factor.note}</p>
            </li>
          ))}
        </ul>
        <p className="border-t px-5 py-3 text-xs text-muted-foreground sm:px-6">
          These are illustrative demo scores, not validated AI confidence probabilities. A match
          with disputed liability or contradictory evidence is flagged as potentially misleading
          whatever its score.
        </p>
      </Panel>

      <Panel>
        <PanelHeader
          icon={PlugZap}
          title="Data and integration"
          description={
            isUsingMockData()
              ? "Currently running on bundled synthetic data with a local matching engine."
              : "Historical claims and evidence are loaded from the Spring Boot backend; matching runs in this frontend."
          }
        />
        <div className="space-y-3 px-5 py-5 text-sm text-foreground sm:px-6">
          <p>
            The bundled scenarios and backend seed records are synthetic. Claim analysis matching
            runs locally in the browser; claims you create and explicit similarity or assistant
            requests are sent to the configured backend.
          </p>
          <p>
            The interface reads claims through one service layer. When connected to the backend, it
            uses:
          </p>
          <ul className="space-y-1.5 font-mono text-xs">
            <li className="rounded-md border bg-muted px-3 py-2">GET /api/claims</li>
            <li className="rounded-md border bg-muted px-3 py-2">GET /api/claims/:id/evidence</li>
            <li className="rounded-md border bg-muted px-3 py-2">POST /api/claims</li>
            <li className="rounded-md border bg-muted px-3 py-2">POST /api/claims/similar</li>
            <li className="rounded-md border bg-muted px-3 py-2">POST /api/ai/ask</li>
            <li className="rounded-md border bg-muted px-3 py-2">
              Local matching engine compares claims loaded from the backend
            </li>
          </ul>
          <Button asChild className="mt-2 bg-brand text-brand-foreground hover:bg-brand/90">
            <Link to="/">Start a new claim analysis</Link>
          </Button>
        </div>
      </Panel>
    </div>
  );
}
