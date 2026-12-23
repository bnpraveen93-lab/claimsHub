import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Clock, FileStack, GitCompareArrows, Lightbulb, PieChart, Scale } from "lucide-react";
import type { ReactNode } from "react";

import { PageIntro, Panel, PanelHeader } from "@/components/claimiq/primitives";
import { RouteError, RouteNotFound } from "@/components/claimiq/route-states";
import { getOutcomeAnalytics, historicalClaimsQueryOptions } from "@/lib/claims-api";

export const Route = createFileRoute("/insights")({
  loader: ({ context }) => context.queryClient.ensureQueryData(historicalClaimsQueryOptions),
  head: () => ({
    meta: [
      { title: "Investigation Insights | ClaimIQ" },
      {
        name: "description",
        content:
          "Patterns across historical claims: how long investigations took, which evidence mattered and where liability was disputed.",
      },
      { property: "og:title", content: "Investigation Insights | ClaimIQ" },
      {
        property: "og:description",
        content: "Investigation patterns drawn from the historical claims dataset.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: InvestigationInsights,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

function tally(values: string[]): { label: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .toSorted((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

function average(values: Array<number | null>): number {
  const completed = values.filter((value): value is number => value !== null);
  if (completed.length === 0) return 0;
  return Math.round(completed.reduce((sum, value) => sum + value, 0) / completed.length);
}

function Stat({ label, value, hint }: { label: string; value: ReactNode; hint: string }) {
  return (
    <div className="rounded-xl border bg-card p-5 shadow-card">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-foreground">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

function BarList({
  items,
  max,
  unit,
}: {
  items: { label: string; count: number }[];
  max: number;
  unit?: string;
}) {
  return (
    <ul className="space-y-3 px-5 py-5 sm:px-6">
      {items.map((item) => (
        <li key={item.label}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="font-medium text-foreground">{item.label}</span>
            <span className="tabular-nums text-muted-foreground">
              {item.count}
              {unit ? ` ${unit}` : ""}
            </span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-brand"
              style={{ width: `${(item.count / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function InvestigationInsights() {
  const { data: claims } = useSuspenseQuery(historicalClaimsQueryOptions);
  const outcomes = useQuery({
    queryKey: ["outcome-analytics"],
    queryFn: getOutcomeAnalytics,
  });

  const byType = tally(claims.map((claim) => claim.accidentType));
  const byDocument = tally(claims.flatMap((claim) => claim.evidence.map((doc) => doc.type)));
  const disputed = claims.filter((claim) => claim.liabilityStatus === "Disputed");
  const established = claims.filter((claim) => claim.liabilityStatus === "Established");
  const contradictory = claims.filter((claim) => claim.contradictions.length > 0);
  const durations = claims
    .flatMap((claim) =>
      claim.investigationDays === null
        ? []
        : [
            {
              label: `${claim.id} · ${claim.liabilityStatus}`,
              count: claim.investigationDays,
            },
          ],
    )
    .toSorted((a, b) => b.count - a.count);
  const longest = Math.max(...durations.map((item) => item.count), 1);

  return (
    <div className="space-y-6">
      <PageIntro
        title="Investigation Insights"
        description="Patterns across the historical claims. They describe past investigations and are not predictions for any new claim."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Historical claims" value={claims.length} hint="Synthetic demo records" />
        <Stat
          label="Average investigation"
          value={`${average(claims.map((c) => c.investigationDays))} days`}
          hint="Across claims with a recorded duration"
        />
        <Stat
          label="Disputed liability"
          value={disputed.length}
          hint={`Averaged ${average(disputed.map((c) => c.investigationDays))} days, vs ${average(established.map((c) => c.investigationDays))} when established`}
        />
        <Stat
          label="Contradictory evidence"
          value={contradictory.length}
          hint="Claims where documents disagreed"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel>
          <PanelHeader icon={PieChart} title="Claims by accident type" />
          <BarList items={byType} max={claims.length} unit="claims" />
        </Panel>
        <Panel>
          <PanelHeader
            icon={FileStack}
            title="Documents investigations relied on"
            description="How often each document type appears on file."
          />
          <BarList items={byDocument} max={claims.length} unit="claims" />
        </Panel>
        <Panel>
          <PanelHeader
            icon={Clock}
            title="Investigation length by claim"
            description="Disputed liability took the longest to investigate."
          />
          <BarList items={durations} max={longest} unit="days" />
        </Panel>
        <Panel>
          <PanelHeader
            icon={GitCompareArrows}
            title="Claims with contradictory evidence"
            description="Cases that look similar on damage but should be compared with care."
          />
          <ul className="divide-y">
            {contradictory.map((claim) => (
              <li key={claim.id} className="px-5 py-4 sm:px-6">
                <Link
                  to="/history"
                  search={{ claim: claim.id }}
                  className="text-sm font-semibold text-brand underline-offset-4 hover:underline"
                >
                  {claim.id}
                </Link>
                <span className="ml-2 text-xs text-muted-foreground">
                  {claim.accidentType} · {claim.location}
                </span>
                {claim.contradictions.map((issue) => (
                  <p key={issue.label} className="mt-1 text-sm text-foreground">
                    {issue.detail}
                    {issue.ref ? (
                      <span className="ml-1 font-mono text-xs text-muted-foreground">
                        {claim.id} / {issue.ref}
                      </span>
                    ) : null}
                  </p>
                ))}
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <Panel>
        <PanelHeader
          icon={Scale}
          title="Backend outcome analytics"
          description="Resolved-claim outcome totals from the API analytics resource."
        />
        {outcomes.error ? (
          <p role="alert" className="p-5 text-sm text-critical">
            Outcome analytics could not be loaded: {outcomes.error.message}
          </p>
        ) : outcomes.isPending ? (
          <p className="p-5 text-sm text-muted-foreground">Loading outcome analytics…</p>
        ) : (
          <div className="p-5">
            <p className="text-sm text-muted-foreground">
              {outcomes.data.resolvedClaims} resolved claims
              {outcomes.data.syntheticDataset ? " · synthetic dataset" : ""}
            </p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {Object.entries(outcomes.data.outcomes)
                .toSorted(([left], [right]) => left.localeCompare(right))
                .map(([outcome, count]) => (
                  <li
                    key={outcome}
                    className="flex items-center justify-between gap-3 rounded-lg border bg-card px-3 py-2 text-sm"
                  >
                    <span>{outcome}</span>
                    <span className="font-semibold tabular-nums">{count}</span>
                  </li>
                ))}
            </ul>
          </div>
        )}
      </Panel>

      <Panel>
        <PanelHeader
          icon={Lightbulb}
          title="Lessons recorded on past investigations"
          description="Each lesson links back to the claim it came from."
        />
        <ul className="grid gap-x-8 gap-y-4 px-5 py-5 sm:px-6 md:grid-cols-2">
          {claims.flatMap((claim) =>
            claim.lessons.map((lesson) => (
              <li key={`${claim.id}-${lesson}`} className="flex items-start gap-3">
                <Scale className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
                <p className="text-sm text-foreground">
                  {lesson}{" "}
                  <Link
                    to="/history"
                    search={{ claim: claim.id }}
                    className="font-mono text-xs font-semibold text-brand underline-offset-4 hover:underline"
                  >
                    {claim.id}
                  </Link>
                </p>
              </li>
            )),
          )}
        </ul>
      </Panel>
    </div>
  );
}
