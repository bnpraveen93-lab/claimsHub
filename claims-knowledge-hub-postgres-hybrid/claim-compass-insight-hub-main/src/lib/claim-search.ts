import type { HistoricalClaim } from "./claim-types";

/** Free-text match on the fields an adjuster would search a historical claim by. */
export function matchesClaimQuery(claim: HistoricalClaim, query: string): boolean {
  const needle = query.trim().toLowerCase();
  if (needle.length === 0) return true;
  const haystack = [
    claim.id,
    claim.accidentType,
    claim.location,
    claim.policyType,
    claim.liabilityStatus,
    claim.damageDescription,
    claim.outcome,
    ...claim.damage,
    ...claim.evidence.map((doc) => doc.ref),
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(needle);
}
