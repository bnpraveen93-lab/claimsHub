import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Search, Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageIntro, Panel, PanelHeader } from "@/components/claimiq/primitives";
import {
  createClaim,
  findSimilarClaims,
  getClaim,
  getClaimEvidence,
  listClaims,
  type BackendClaim,
  type CreateClaimRequest,
  type SimilarClaimRequest,
} from "@/lib/claims-api";

export const Route = createFileRoute("/claims")({
  head: () => ({ meta: [{ title: "Claims | ClaimIQ" }] }),
  component: Claims,
});

function ErrorMessage({ children }: { children: string }) {
  return (
    <p role="alert" className="rounded-lg border border-critical/30 bg-critical-soft p-3 text-sm">
      {children}
    </p>
  );
}

function optionalText(form: FormData, key: string): string | undefined {
  const value = String(form.get(key) ?? "").trim();
  return value.length > 0 ? value : undefined;
}

function Claims() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState("");
  const [lossType, setLossType] = useState("");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [createInputError, setCreateInputError] = useState("");
  const [similarInputError, setSimilarInputError] = useState("");

  const claimsQuery = useQuery({
    queryKey: ["backend-claims", status, lossType],
    queryFn: () =>
      listClaims({
        ...(status ? { status } : {}),
        ...(lossType ? { lossType } : {}),
      }),
  });
  const detailQuery = useQuery({
    queryKey: ["backend-claim", selectedId],
    queryFn: () => getClaim(selectedId ?? 0),
    enabled: selectedId !== null,
  });
  const evidenceQuery = useQuery({
    queryKey: ["backend-claim-evidence", selectedId],
    queryFn: () => getClaimEvidence(selectedId ?? 0),
    enabled: selectedId !== null,
  });

  const createMutation = useMutation({
    mutationFn: createClaim,
    onSuccess: async (created) => {
      await queryClient.invalidateQueries({ queryKey: ["backend-claims"] });
      setSelectedId(created.id);
    },
  });
  const similarMutation = useMutation({ mutationFn: findSimilarClaims });

  const visibleClaims = (claimsQuery.data ?? []).filter((claim) => {
    const text = `${claim.claimNumber} ${claim.description} ${claim.location ?? ""}`.toLowerCase();
    return text.includes(search.trim().toLowerCase());
  });

  function submitCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const year = optionalText(form, "vehicleYear");
    if (year && !Number.isInteger(Number(year))) {
      setCreateInputError("Enter a whole vehicle year.");
      return;
    }
    setCreateInputError("");
    const payload: CreateClaimRequest = {
      claimNumber: String(form.get("claimNumber") ?? "").trim(),
      lossType: String(form.get("createLossType") ?? ""),
      description: String(form.get("description") ?? "").trim(),
      ...(optionalText(form, "location") ? { location: optionalText(form, "location") } : {}),
      ...(optionalText(form, "lossDate") ? { lossDate: optionalText(form, "lossDate") } : {}),
      ...(optionalText(form, "vehicleMake")
        ? { vehicleMake: optionalText(form, "vehicleMake") }
        : {}),
      ...(optionalText(form, "vehicleModel")
        ? { vehicleModel: optionalText(form, "vehicleModel") }
        : {}),
      ...(year ? { vehicleYear: Number(year) } : {}),
      ...(optionalText(form, "damageType") ? { damageType: optionalText(form, "damageType") } : {}),
      ...(optionalText(form, "liabilityStatus")
        ? { liabilityStatus: optionalText(form, "liabilityStatus") }
        : {}),
      ...(optionalText(form, "coverageType")
        ? { coverageType: optionalText(form, "coverageType") }
        : {}),
    };
    createMutation.mutate(payload);
    event.currentTarget.reset();
  }

  function submitSimilar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const year = optionalText(form, "similarVehicleYear");
    if (year && !Number.isInteger(Number(year))) {
      setSimilarInputError("Enter a whole vehicle year.");
      return;
    }
    setSimilarInputError("");
    const payload: SimilarClaimRequest = {
      lossType: String(form.get("similarLossType") ?? ""),
      description: String(form.get("similarDescription") ?? "").trim(),
      limit: 5,
      ...(optionalText(form, "similarLocation")
        ? { location: optionalText(form, "similarLocation") }
        : {}),
      ...(optionalText(form, "similarVehicleMake")
        ? { vehicleMake: optionalText(form, "similarVehicleMake") }
        : {}),
      ...(optionalText(form, "similarVehicleModel")
        ? { vehicleModel: optionalText(form, "similarVehicleModel") }
        : {}),
      ...(year ? { vehicleYear: Number(year) } : {}),
      ...(optionalText(form, "similarDamageType")
        ? { damageType: optionalText(form, "similarDamageType") }
        : {}),
      ...(optionalText(form, "similarLiabilityStatus")
        ? { liabilityStatus: optionalText(form, "similarLiabilityStatus") }
        : {}),
      ...(optionalText(form, "similarCoverageType")
        ? { coverageType: optionalText(form, "similarCoverageType") }
        : {}),
    };
    similarMutation.mutate(payload);
  }

  const selectedClaim: BackendClaim | undefined = detailQuery.data;

  return (
    <div className="space-y-6">
      <PageIntro
        title="Claims"
        description="Browse and filter backend claims, inspect evidence, create a claim, or request a similar-claim ranking."
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel>
          <PanelHeader
            title="Create claim"
            description="New claims are saved with OPEN status."
            icon={Search}
          />
          <form className="grid gap-4 p-5 sm:grid-cols-2" onSubmit={submitCreate}>
            <div className="space-y-1.5">
              <Label htmlFor="claimNumber">Claim number *</Label>
              <Input id="claimNumber" name="claimNumber" required maxLength={40} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="createLossType">Loss type *</Label>
              <select
                id="createLossType"
                name="createLossType"
                required
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="AUTO_COLLISION">Auto collision</option>
                <option value="AUTO_GLASS">Auto glass</option>
              </select>
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="description">Description *</Label>
              <textarea
                id="description"
                name="description"
                required
                minLength={15}
                maxLength={2000}
                className="min-h-20 w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="location">Location</Label>
              <Input id="location" name="location" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lossDate">Loss date</Label>
              <Input id="lossDate" name="lossDate" type="date" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vehicleMake">Vehicle make</Label>
              <Input id="vehicleMake" name="vehicleMake" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vehicleModel">Vehicle model</Label>
              <Input id="vehicleModel" name="vehicleModel" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vehicleYear">Vehicle year</Label>
              <Input id="vehicleYear" name="vehicleYear" type="number" step="1" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="damageType">Damage type</Label>
              <Input id="damageType" name="damageType" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="liabilityStatus">Liability status</Label>
              <Input id="liabilityStatus" name="liabilityStatus" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="coverageType">Coverage type</Label>
              <Input id="coverageType" name="coverageType" />
            </div>
            {createMutation.error ? (
              <div className="sm:col-span-2">
                <ErrorMessage>{createMutation.error.message}</ErrorMessage>
              </div>
            ) : null}
            {createInputError ? (
              <div className="sm:col-span-2">
                <ErrorMessage>{createInputError}</ErrorMessage>
              </div>
            ) : null}
            {createMutation.isSuccess ? (
              <p role="status" className="text-sm text-success">
                Claim {createMutation.data.claimNumber} created.
              </p>
            ) : null}
            <div className="sm:col-span-2">
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? "Saving…" : "Create claim"}
              </Button>
            </div>
          </form>
        </Panel>

        <Panel>
          <PanelHeader
            title="Find similar claims"
            description="Ask the backend to rank resolved claims using weighted fields and keywords."
            icon={Sparkles}
          />
          <form className="grid gap-4 p-5 sm:grid-cols-2" onSubmit={submitSimilar}>
            <div className="space-y-1.5">
              <Label htmlFor="similarLossType">Loss type *</Label>
              <select
                id="similarLossType"
                name="similarLossType"
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="AUTO_COLLISION">Auto collision</option>
                <option value="AUTO_GLASS">Auto glass</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="similarLocation">Location</Label>
              <Input id="similarLocation" name="similarLocation" />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="similarDescription">Description *</Label>
              <textarea
                id="similarDescription"
                name="similarDescription"
                required
                className="min-h-20 w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="similarVehicleMake">Vehicle make</Label>
              <Input id="similarVehicleMake" name="similarVehicleMake" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="similarVehicleModel">Vehicle model</Label>
              <Input id="similarVehicleModel" name="similarVehicleModel" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="similarVehicleYear">Vehicle year</Label>
              <Input id="similarVehicleYear" name="similarVehicleYear" type="number" step="1" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="similarDamageType">Damage type</Label>
              <Input id="similarDamageType" name="similarDamageType" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="similarLiabilityStatus">Liability status</Label>
              <Input id="similarLiabilityStatus" name="similarLiabilityStatus" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="similarCoverageType">Coverage type</Label>
              <Input id="similarCoverageType" name="similarCoverageType" />
            </div>
            {similarInputError ? (
              <div className="sm:col-span-2">
                <ErrorMessage>{similarInputError}</ErrorMessage>
              </div>
            ) : null}
            {similarMutation.error ? (
              <div className="sm:col-span-2">
                <ErrorMessage>{similarMutation.error.message}</ErrorMessage>
              </div>
            ) : null}
            <div className="sm:col-span-2">
              <Button type="submit" disabled={similarMutation.isPending}>
                {similarMutation.isPending ? "Searching…" : "Search similar claims"}
              </Button>
            </div>
          </form>
          {similarMutation.data ? (
            <div className="space-y-3 border-t p-5">
              <p className="text-sm text-muted-foreground">{similarMutation.data.disclaimer}</p>
              {similarMutation.data.matches.map((match) => (
                <article key={match.claim.id} className="rounded-lg border p-4">
                  <div className="flex flex-wrap justify-between gap-2">
                    <h3 className="font-semibold">{match.claim.claimNumber}</h3>
                    <span className="font-semibold tabular-nums">
                      {match.similarityPercent}% similar
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{match.claim.description}</p>
                  <p className="mt-2 text-xs">
                    Matched: {match.matchedFactors.join(", ") || "No fields"}
                  </p>
                  {match.materialDifferences.length > 0 ? (
                    <p className="mt-1 text-xs text-warning-ink">
                      Differences: {match.materialDifferences.join(", ")}
                    </p>
                  ) : null}
                </article>
              ))}
              {similarMutation.data.matches.length === 0 ? (
                <p className="text-sm text-muted-foreground">No similar resolved claims found.</p>
              ) : null}
            </div>
          ) : null}
        </Panel>
      </div>

      <Panel>
        <PanelHeader
          title="Claims register"
          description="Filter the backend list and open a claim to inspect details and evidence."
          icon={Search}
        />
        <div className="grid gap-3 border-b p-5 sm:grid-cols-3">
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search number, description, location"
            aria-label="Search claims"
          />
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            aria-label="Filter by status"
            className="h-10 rounded-md border bg-background px-3 text-sm"
          >
            <option value="">All statuses</option>
            <option value="OPEN">Open</option>
            <option value="RESOLVED">Resolved</option>
          </select>
          <select
            value={lossType}
            onChange={(event) => setLossType(event.target.value)}
            aria-label="Filter by loss type"
            className="h-10 rounded-md border bg-background px-3 text-sm"
          >
            <option value="">All loss types</option>
            <option value="AUTO_COLLISION">Auto collision</option>
            <option value="AUTO_GLASS">Auto glass</option>
          </select>
        </div>
        {claimsQuery.error ? (
          <div className="p-5">
            <ErrorMessage>{claimsQuery.error.message}</ErrorMessage>
          </div>
        ) : claimsQuery.isPending ? (
          <p className="p-5 text-sm text-muted-foreground">Loading claims…</p>
        ) : (
          <ul className="divide-y">
            {visibleClaims.map((claim) => (
              <li key={claim.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-semibold">{claim.claimNumber}</p>
                  <p className="text-sm text-muted-foreground">
                    {claim.status} · {claim.lossType} · {claim.location ?? "Location unavailable"}
                  </p>
                  <p className="mt-1 max-w-3xl text-sm">{claim.description}</p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedId(selectedId === claim.id ? null : claim.id)}
                >
                  {selectedId === claim.id ? "Close details" : "Details & evidence"}
                </Button>
              </li>
            ))}
            {visibleClaims.length === 0 ? (
              <li className="p-5 text-sm text-muted-foreground">No claims match these filters.</li>
            ) : null}
          </ul>
        )}

        {selectedId !== null ? (
          <section className="border-t bg-muted/30 p-5" aria-live="polite">
            {detailQuery.error ? (
              <ErrorMessage>{detailQuery.error.message}</ErrorMessage>
            ) : detailQuery.isPending ? (
              <p className="text-sm text-muted-foreground">Loading claim details…</p>
            ) : selectedClaim ? (
              <div className="grid gap-5 lg:grid-cols-2">
                <div>
                  <h3 className="font-semibold">{selectedClaim.claimNumber} details</h3>
                  <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-muted-foreground">Outcome</dt>
                      <dd>{selectedClaim.outcome ?? "Not recorded"}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Liability</dt>
                      <dd>{selectedClaim.liabilityStatus ?? "Not recorded"}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Coverage</dt>
                      <dd>{selectedClaim.coverageType ?? "Not recorded"}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Source</dt>
                      <dd>{selectedClaim.sourceReference ?? "Not recorded"}</dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-muted-foreground">Investigation notes</dt>
                      <dd>{selectedClaim.investigationNotes ?? "Not recorded"}</dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-muted-foreground">Coverage rationale</dt>
                      <dd>{selectedClaim.coverageRationale ?? "Not recorded"}</dd>
                    </div>
                  </dl>
                </div>
                <div>
                  <h3 className="font-semibold">Evidence</h3>
                  {evidenceQuery.error ? (
                    <p role="alert" className="mt-2 text-sm text-critical">
                      {evidenceQuery.error.message}
                    </p>
                  ) : evidenceQuery.isPending ? (
                    <p className="mt-2 text-sm text-muted-foreground">Loading evidence…</p>
                  ) : (
                    <ul className="mt-2 space-y-3">
                      {(evidenceQuery.data ?? []).map((item) => (
                        <li key={item.id} className="rounded-lg border bg-card p-3 text-sm">
                          <p className="font-medium">{item.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {item.documentType} · {item.sourceReference}
                          </p>
                          <p className="mt-1">{item.excerpt ?? "No excerpt recorded."}</p>
                        </li>
                      ))}
                      {evidenceQuery.data?.length === 0 ? (
                        <li className="text-sm text-muted-foreground">No evidence recorded.</li>
                      ) : null}
                    </ul>
                  )}
                </div>
              </div>
            ) : null}
          </section>
        ) : null}
      </Panel>
    </div>
  );
}
