import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Activity, BadgeDollarSign, Clock3, FilePlus2, ListChecks } from "lucide-react";

import { Button } from "@/components/ui/button";
import { PageIntro, Panel, PanelHeader } from "@/components/claimiq/primitives";
import { getBackendHealth, getDashboardMetrics, getOutcomeAnalytics } from "@/lib/claims-api";

export const Route = createFileRoute("/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard | ClaimIQ" }] }),
  component: Dashboard,
});

function Metric({ label, value, note }: { label: string; value: string | number; note: string }) {
  return (
    <div className="rounded-xl border bg-card p-5 shadow-card">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 text-3xl font-semibold tabular-nums text-foreground">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{note}</p>
    </div>
  );
}

function Dashboard() {
  const metrics = useQuery({
    queryKey: ["dashboard-metrics"],
    queryFn: getDashboardMetrics,
    refetchInterval: 30_000,
  });
  const health = useQuery({
    queryKey: ["backend-health"],
    queryFn: getBackendHealth,
    refetchInterval: 30_000,
    retry: false,
  });
  const analytics = useQuery({
    queryKey: ["outcome-analytics"],
    queryFn: getOutcomeAnalytics,
  });

  const metric = metrics.data;
  const outcomes = Object.entries(analytics.data?.outcomes ?? {}).toSorted(([left], [right]) =>
    left.localeCompare(right),
  );

  return (
    <div className="space-y-6">
      <PageIntro
        title="Claims Dashboard"
        description="Live claim and outcome metrics from the local claims backend."
      />

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-5 py-4">
        <div className="flex items-center gap-2 text-sm">
          <Activity
            className={`size-4 ${health.data?.status === "UP" ? "text-success" : "text-critical"}`}
            aria-hidden="true"
          />
          <span className="font-medium">Backend status</span>
          <span className="text-muted-foreground">
            {health.isPending ? "Checking…" : (health.data?.status ?? "Unavailable")}
          </span>
        </div>
        <Button asChild size="sm">
          <Link to="/claims">
            <ListChecks aria-hidden="true" />
            Manage claims
          </Link>
        </Button>
      </div>

      {metrics.isError ? (
        <p
          role="alert"
          className="rounded-lg border border-critical/30 bg-critical-soft p-4 text-sm"
        >
          Dashboard metrics could not be loaded: {metrics.error.message}
        </p>
      ) : null}
      {health.isError ? (
        <p role="alert" className="rounded-lg border border-warning/40 bg-warning-soft p-4 text-sm">
          Backend health check failed: {health.error.message}
        </p>
      ) : null}

      {metric ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Total claims" value={metric.totalClaims} note="Records in the database" />
          <Metric label="Open claims" value={metric.openClaims} note="Awaiting resolution" />
          <Metric
            label="Resolved claims"
            value={metric.resolvedClaims}
            note={metric.syntheticDataset ? "Synthetic demo records" : "Historical records"}
          />
          <Metric
            label="Average resolution"
            value={`${metric.averageResolutionDays} days`}
            note="Among resolved claims"
          />
        </div>
      ) : metrics.isPending ? (
        <p className="text-sm text-muted-foreground">Loading dashboard metrics…</p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel>
          <PanelHeader
            icon={BadgeDollarSign}
            title="Historical settlement range"
            description="Observed range across resolved claims; not a recommendation."
          />
          <div className="px-5 py-6 sm:px-6">
            {metric ? (
              <p className="text-2xl font-semibold tabular-nums text-foreground">
                {new Intl.NumberFormat("en-US", {
                  style: "currency",
                  currency: "USD",
                  maximumFractionDigits: 0,
                }).format(metric.historicalSettlementBand.min)}
                {" – "}
                {new Intl.NumberFormat("en-US", {
                  style: "currency",
                  currency: "USD",
                  maximumFractionDigits: 0,
                }).format(metric.historicalSettlementBand.max)}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">Metrics unavailable.</p>
            )}
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            icon={Clock3}
            title="Resolved outcomes"
            description="Counts returned by the backend analytics endpoint."
          />
          {analytics.isError ? (
            <p role="alert" className="px-5 py-4 text-sm text-critical">
              Outcome analytics could not be loaded: {analytics.error.message}
            </p>
          ) : analytics.isPending ? (
            <p className="px-5 py-4 text-sm text-muted-foreground">Loading outcomes…</p>
          ) : (
            <ul className="divide-y px-5 sm:px-6">
              {outcomes.map(([outcome, count]) => (
                <li key={outcome} className="flex justify-between gap-3 py-3 text-sm">
                  <span className="text-foreground">{outcome}</span>
                  <span className="font-semibold tabular-nums text-foreground">{count}</span>
                </li>
              ))}
              {outcomes.length === 0 ? (
                <li className="py-4 text-sm text-muted-foreground">No resolved outcomes yet.</li>
              ) : null}
            </ul>
          )}
        </Panel>
      </div>

      <div className="flex flex-wrap gap-3">
        <Button asChild variant="outline">
          <Link to="/">
            <FilePlus2 aria-hidden="true" />
            Analyze a claim
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/assistant">Open claims assistant</Link>
        </Button>
      </div>
    </div>
  );
}
