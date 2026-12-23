import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronDown, FileText, Search, TriangleAlert } from "lucide-react";

import { PageIntro, Panel, ToneBadge, formatDate } from "@/components/claimiq/primitives";
import { RouteError, RouteNotFound } from "@/components/claimiq/route-states";
import { Input } from "@/components/ui/input";
import { matchesClaimQuery } from "@/lib/claim-search";
import { ACCIDENT_TYPES, type HistoricalClaim, type Tone } from "@/lib/claim-types";
import { historicalClaimsQueryOptions } from "@/lib/claims-api";
import { cn } from "@/lib/utils";

interface HistorySearch {
  q?: string;
  type?: string;
  claim?: string;
}

function buildSearch(q: string | undefined, type: string | undefined, claim: string | undefined) {
  const search: HistorySearch = {};
  if (q) search.q = q;
  if (type) search.type = type;
  if (claim) search.claim = claim;
  return search;
}

export const Route = createFileRoute("/history")({
  validateSearch: (search: Record<string, unknown>): HistorySearch => {
    const text = (key: string) => {
      const value = search[key];
      return typeof value === "string" && value.length > 0 ? value : undefined;
    };
    return buildSearch(text("q"), text("type"), text("claim"));
  },
  loader: ({ context }) => context.queryClient.ensureQueryData(historicalClaimsQueryOptions),
  head: () => ({
    meta: [
      { title: "Claims History | ClaimIQ" },
      {
        name: "description",
        content:
          "Browse the historical insurance claims ClaimIQ compares against, with outcomes and evidence references.",
      },
      { property: "og:title", content: "Claims History | ClaimIQ" },
      {
        property: "og:description",
        content: "Search and open historical claims, their outcomes and their source documents.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ClaimsHistory,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
});

const LIABILITY_TONE: Record<HistoricalClaim["liabilityStatus"], Tone> = {
  Established: "success",
  Disputed: "warning",
  "Under Investigation": "info",
  "Not Applicable": "neutral",
};

function ClaimDetail({ claim }: { claim: HistoricalClaim }) {
  return (
    <div className="grid gap-5 border-t bg-muted/40 px-5 py-5 sm:px-6 lg:grid-cols-2">
      <div className="space-y-4">
        <div>
          <p className="text-xs text-muted-foreground">Damage description</p>
          <p className="mt-0.5 text-sm text-foreground">{claim.damageDescription}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Historical outcome</p>
          <p className="mt-0.5 text-sm font-medium text-foreground">{claim.outcome}</p>
          <p className="mt-1 text-sm text-muted-foreground">{claim.outcomeDetail}</p>
        </div>
        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-xs text-muted-foreground">Vehicle</dt>
            <dd className="font-medium text-foreground">{claim.vehicle}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Investigation length</dt>
            <dd className="font-medium text-foreground">
              {claim.investigationDays === null ? "In progress" : `${claim.investigationDays} days`}
            </dd>
          </div>
        </dl>
      </div>
      <div className="space-y-4">
        <div>
          <p className="text-xs text-muted-foreground">Evidence on file</p>
          <ul className="mt-1.5 space-y-2">
            {claim.evidence.map((doc) => (
              <li key={doc.ref} className="flex items-start gap-2 text-sm">
                <FileText
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden="true"
                />
                <span>
                  <span className="font-mono text-xs font-semibold text-foreground">{doc.ref}</span>
                  <span className="text-muted-foreground"> · {doc.type}</span>
                  <span className="block text-foreground">{doc.finding}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        {claim.contradictions.length > 0 ? (
          <div className="rounded-lg border border-warning/50 bg-warning-soft/60 p-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-warning-ink">
              <TriangleAlert className="size-3.5" aria-hidden="true" />
              Contradictory evidence recorded
            </p>
            <ul className="mt-1.5 space-y-1 text-sm text-foreground">
              {claim.contradictions.map((issue) => (
                <li key={issue.label}>
                  {issue.detail}
                  {issue.ref ? <span className="ml-1 font-mono text-xs">({issue.ref})</span> : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div>
          <p className="text-xs text-muted-foreground">Lesson from this case</p>
          <ul className="mt-0.5 text-sm text-foreground">
            {claim.lessons.map((lesson) => (
              <li key={lesson}>{lesson}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function ClaimsHistory() {
  const { data: claims } = useSuspenseQuery(historicalClaimsQueryOptions);
  const { q, type, claim: openId } = Route.useSearch();
  const navigate = Route.useNavigate();

  const visible = claims.filter(
    (claim) => matchesClaimQuery(claim, q ?? "") && (!type || claim.accidentType === type),
  );
  const typesInUse = ACCIDENT_TYPES.filter((name) => claims.some((c) => c.accidentType === name));

  return (
    <div className="space-y-6">
      <PageIntro
        title="Claims History"
        description={`The ${claims.length} synthetic historical claims that every new claim is compared against. Open a claim to see its outcome and source documents.`}
      />

      <Panel>
        <div className="flex flex-col gap-3 border-b px-5 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={q ?? ""}
              onChange={(event) =>
                void navigate({
                  to: "/history",
                  search: buildSearch(event.target.value, type, openId),
                  replace: true,
                })
              }
              placeholder="Filter by ID, location, damage or document"
              aria-label="Filter historical claims"
              className="h-10 bg-card pl-9"
            />
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Accident type">
            {[undefined, ...typesInUse].map((name) => (
              <Link
                key={name ?? "all"}
                to="/history"
                search={buildSearch(q, name, openId)}
                replace
                aria-current={type === name ? "true" : undefined}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                  type === name
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-card text-foreground hover:bg-accent",
                )}
              >
                {name ?? "All types"}
              </Link>
            ))}
          </div>
        </div>

        {visible.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-semibold text-foreground">No historical claims match.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Try a different search term or{" "}
              <Link
                to="/history"
                className="font-medium text-brand underline-offset-4 hover:underline"
              >
                clear the filters
              </Link>
              .
            </p>
          </div>
        ) : (
          <ul className="divide-y">
            {visible.map((claim) => {
              const open = claim.id === openId;
              return (
                <li key={claim.id}>
                  <Link
                    to="/history"
                    search={buildSearch(q, type, open ? undefined : claim.id)}
                    replace
                    resetScroll={false}
                    aria-expanded={open}
                    className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-5 py-4 outline-hidden transition-colors hover:bg-accent/60 focus-visible:bg-accent/60 sm:px-6"
                  >
                    <span className="grid min-w-0 gap-x-6 gap-y-1 sm:grid-cols-[5rem_minmax(0,1fr)] lg:grid-cols-[5rem_minmax(0,2fr)_minmax(0,1fr)_auto] lg:items-center">
                      <span className="text-sm font-semibold text-foreground">{claim.id}</span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-medium text-foreground">
                          {claim.accidentType} · {claim.circumstance}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {claim.location} ·{" "}
                          {claim.dateOfLoss ? formatDate(claim.dateOfLoss) : "Date unknown"} ·{" "}
                          {claim.policyType}
                        </span>
                      </span>
                      <span className="truncate text-sm text-muted-foreground sm:col-start-2 lg:col-start-auto">
                        {claim.damage.length > 0 ? claim.damage.join(", ") : "No damage assessed"}
                      </span>
                      <span className="sm:col-start-2 lg:col-start-auto">
                        <ToneBadge tone={LIABILITY_TONE[claim.liabilityStatus]}>
                          Liability: {claim.liabilityStatus}
                        </ToneBadge>
                      </span>
                    </span>
                    <ChevronDown
                      className={cn(
                        "size-4 shrink-0 text-muted-foreground transition-transform",
                        open && "rotate-180",
                      )}
                      aria-hidden="true"
                    />
                  </Link>
                  {open ? <ClaimDetail claim={claim} /> : null}
                </li>
              );
            })}
          </ul>
        )}
        <p className="border-t px-5 py-3 text-xs text-muted-foreground sm:px-6">
          Showing {visible.length} of {claims.length} historical claims. All records are synthetic.
        </p>
      </Panel>
    </div>
  );
}
