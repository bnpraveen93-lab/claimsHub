import type {
  AnalysisResult,
  ClaimInput,
  ClaimMatch,
  ComparisonRow,
  HistoricalClaim,
  ScoreFactor,
} from "./claim-types";
import {
  FRONT_PARTS,
  REAR_PARTS,
  SIDE_PARTS,
  buildEvidenceGaps,
  buildRecommendations,
  buildTraceability,
  countIn,
  findContradictions,
} from "./investigation-plan";

/**
 * Local, deterministic matching engine for bundled or backend-provided claim data.
 * It only ranks and explains historical claims. It never approves, rejects or
 * prices a claim: those decisions stay with the human adjuster.
 * Scores are illustrative demo scores, not validated AI confidence.
 */

export const SCORING_WEIGHTS = {
  accidentType: 30,
  circumstance: 10,
  damage: 33,
  policy: 12,
  location: 7,
  liability: 8,
} as const;

/** A historical claim below this score is never presented as a precedent. */
export const RELEVANCE_THRESHOLD = 60;
const STRONG_THRESHOLD = 80;

const KNOWN_LOCATIONS = [
  "Chennai",
  "Bengaluru",
  "Kochi",
  "Mumbai",
  "Hyderabad",
  "Pune",
  "Delhi",
  "Coimbatore",
  "Guwahati",
  "Kolkata",
  "Madurai",
];

const UNSPECIFIED = "Not specified";

export function detectLocation(text: string): string | null {
  const lower = text.toLowerCase();
  return KNOWN_LOCATIONS.find((city) => lower.includes(city.toLowerCase())) ?? null;
}

export function deriveCircumstance(input: ClaimInput): string {
  const text = input.description.toLowerCase();
  if (input.accidentType === "Collision") {
    const zones = [
      { label: "Front-end impact", count: countIn(input.damage, FRONT_PARTS), word: "front" },
      { label: "Rear-end impact", count: countIn(input.damage, REAR_PARTS), word: "rear" },
      { label: "Side impact", count: countIn(input.damage, SIDE_PARTS), word: "side" },
    ];
    const best = zones.toSorted((a, b) => b.count - a.count)[0];
    if (best && best.count > 0) return best.label;
    return zones.find((zone) => text.includes(zone.word))?.label ?? UNSPECIFIED;
  }
  if (input.accidentType === "Flood") {
    if (/parked|basement|submerged|stationary/.test(text)) return "Parked vehicle submerged";
    if (/drove|driven|driving/.test(text)) return "Driven through floodwater";
    return UNSPECIFIED;
  }
  if (input.accidentType === "Theft") return "Vehicle stolen while parked";
  if (input.accidentType === "Fire") {
    return input.damage.includes("Engine") || input.damage.includes("Bonnet")
      ? "Engine bay fire"
      : UNSPECIFIED;
  }
  return UNSPECIFIED;
}

function overlap(a: string[], b: string[]) {
  const shared = a.filter((item) => b.includes(item));
  const union = new Set([...a, ...b]).size;
  return { shared, ratio: union === 0 ? 0 : shared.length / union };
}

function list(items: string[]): string {
  if (items.length === 0) return "None recorded";
  return items.join(", ");
}

function sentenceList(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1) ?? ""}`;
}

interface ClaimContext {
  input: ClaimInput;
  circumstance: string;
  location: string | null;
}

function scoreClaim(ctx: ClaimContext, claim: HistoricalClaim): ScoreFactor[] {
  const { input, circumstance, location } = ctx;
  const damage = overlap(input.damage, claim.damage);
  const sameType = input.accidentType === claim.accidentType;
  const sameCircumstance = circumstance !== UNSPECIFIED && circumstance === claim.circumstance;
  const w = SCORING_WEIGHTS;
  const policyWeight = claim.policyType === "Unknown" ? 0 : w.policy;
  const samePolicy = claim.policyType !== "Unknown" && input.policyType === claim.policyType;
  const sameLocation = location !== null && location === claim.location;
  const sameLiability = input.liabilityStatus === claim.liabilityStatus;
  return [
    {
      key: "accidentType",
      label: "Accident type",
      weight: w.accidentType,
      earned: sameType ? w.accidentType : 0,
      note: sameType
        ? `Both are ${claim.accidentType.toLowerCase()} claims`
        : `${claim.accidentType} vs ${input.accidentType}`,
    },
    {
      key: "circumstance",
      label: "Circumstances",
      weight: w.circumstance,
      earned: sameCircumstance ? w.circumstance : 0,
      note: sameCircumstance ? claim.circumstance : `${claim.circumstance} vs ${circumstance}`,
    },
    {
      key: "damage",
      label: "Vehicle damage",
      weight: w.damage,
      earned: Math.round(w.damage * damage.ratio),
      note:
        damage.shared.length > 0 ? `Shared: ${damage.shared.join(", ")}` : "No overlapping damage",
    },
    {
      key: "policy",
      label: "Policy type",
      weight: policyWeight,
      earned: samePolicy ? policyWeight : 0,
      note:
        claim.policyType === "Unknown"
          ? "Policy type not recorded"
          : samePolicy
            ? claim.policyType
            : `${claim.policyType} vs ${input.policyType}`,
    },
    {
      key: "location",
      label: "Location",
      weight: w.location,
      earned: sameLocation ? w.location : 0,
      note: sameLocation
        ? claim.location
        : `${claim.location} vs ${location ?? "not stated in description"}`,
    },
    {
      key: "liability",
      label: "Liability status",
      weight: w.liability,
      earned: sameLiability ? w.liability : 0,
      note: sameLiability
        ? claim.liabilityStatus
        : `${claim.liabilityStatus} vs ${input.liabilityStatus}`,
    },
  ];
}

function describeNewEvidence(input: ClaimInput): string {
  return input.evidence.length > 0 ? `${list(input.evidence)} available` : "No evidence available";
}

function same(a: string, b: string): Pick<ComparisonRow, "assessment" | "tone"> {
  return a === b
    ? { assessment: "Similar", tone: "success" }
    : { assessment: "Important difference", tone: "critical" };
}

function buildComparison(ctx: ClaimContext, claim: HistoricalClaim): ComparisonRow[] {
  const { input, circumstance, location } = ctx;
  const damage = overlap(input.damage, claim.damage);
  const historicalTypes = [...new Set(claim.evidence.map((doc) => doc.type))];
  const lacking = historicalTypes.filter((type) => !input.evidence.some((have) => have === type));

  const damageVerdict: Pick<ComparisonRow, "assessment" | "tone"> =
    damage.ratio === 1
      ? { assessment: "Similar", tone: "success" }
      : damage.ratio > 0
        ? { assessment: "Partly similar", tone: "warning" }
        : { assessment: "Important difference", tone: "critical" };

  return [
    {
      attribute: "Accident type",
      newValue: input.accidentType,
      historicalValue: claim.accidentType,
      ...same(input.accidentType, claim.accidentType),
    },
    {
      attribute: "Circumstances",
      newValue: circumstance,
      historicalValue: claim.circumstance,
      ...same(circumstance, claim.circumstance),
    },
    {
      attribute: "Damage",
      newValue: list(input.damage),
      historicalValue: list(claim.damage),
      ...damageVerdict,
    },
    {
      attribute: "Policy",
      newValue: input.policyType,
      historicalValue: claim.policyType,
      ...(claim.policyType === "Unknown"
        ? { assessment: "Not recorded", tone: "neutral" as const }
        : same(input.policyType, claim.policyType)),
    },
    {
      attribute: "Liability",
      newValue: input.liabilityStatus,
      historicalValue: claim.liabilityStatus,
      ...same(input.liabilityStatus, claim.liabilityStatus),
    },
    {
      attribute: "Evidence",
      newValue: describeNewEvidence(input),
      historicalValue: list(historicalTypes),
      ...(lacking.length > 0
        ? { assessment: "Evidence gap", tone: "warning" as const }
        : { assessment: "Comparable", tone: "success" as const }),
    },
    {
      attribute: "Location",
      newValue: location ?? "Not stated",
      historicalValue: claim.location,
      ...(location === claim.location
        ? { assessment: "Similar", tone: "success" as const }
        : { assessment: "Minor difference", tone: "neutral" as const }),
    },
  ];
}

function buildMatch(ctx: ClaimContext, claim: HistoricalClaim): Omit<ClaimMatch, "role"> {
  const { input, circumstance, location } = ctx;
  const factors = scoreClaim(ctx, claim);
  const totalWeight = factors.reduce((sum, factor) => sum + factor.weight, 0);
  const score =
    totalWeight === 0
      ? 0
      : Math.round((100 * factors.reduce((sum, factor) => sum + factor.earned, 0)) / totalWeight);
  const damage = overlap(input.damage, claim.damage);
  const extraHistorical = claim.damage.filter((item) => !input.damage.includes(item));
  const extraNew = input.damage.filter((item) => !claim.damage.includes(item));
  const sameType = input.accidentType === claim.accidentType;

  const similarities: string[] = [];
  const differences: string[] = [];

  if (sameType) similarities.push(`Same accident type (${claim.accidentType})`);
  else differences.push(`Different accident type: ${claim.accidentType} vs ${input.accidentType}`);

  if (circumstance !== UNSPECIFIED && circumstance === claim.circumstance) {
    similarities.push(`Same circumstances (${claim.circumstance})`);
  } else {
    differences.push(`Different circumstances: ${claim.circumstance.toLowerCase()}`);
  }

  if (damage.ratio === 1) similarities.push(`Identical damage: ${list(damage.shared)}`);
  else if (damage.shared.length > 0)
    similarities.push(`Overlapping damage: ${list(damage.shared)}`);
  else differences.push("No overlapping vehicle damage");
  if (damage.shared.length > 0 && extraHistorical.length > 0) {
    differences.push(`Historical claim also had damage to: ${list(extraHistorical)}`);
  }
  if (damage.shared.length > 0 && extraNew.length > 0) {
    differences.push(`New claim damage not seen in this case: ${list(extraNew)}`);
  }

  if (claim.policyType === "Unknown") {
    differences.push("Historical policy type not recorded");
  } else if (input.policyType === claim.policyType) {
    similarities.push(`Same policy type (${claim.policyType})`);
  } else {
    differences.push(`Different policy type: ${claim.policyType} vs ${input.policyType}`);
  }

  if (input.liabilityStatus === claim.liabilityStatus) {
    similarities.push(`Same liability status (${claim.liabilityStatus})`);
  } else {
    differences.push(
      `Liability was ${claim.liabilityStatus.toLowerCase()}; the new claim is ${input.liabilityStatus.toLowerCase()}`,
    );
  }

  if (location !== null && location === claim.location) {
    similarities.push(`Same location (${claim.location})`);
  }

  for (const issue of claim.contradictions) {
    const label = issue.label.charAt(0).toUpperCase() + issue.label.slice(1);
    differences.push(issue.ref ? `${label} (${issue.ref})` : label);
  }

  const relevant = score >= RELEVANCE_THRESHOLD;
  const misleading =
    relevant && (claim.liabilityStatus === "Disputed" || claim.contradictions.length > 0);

  let whyNot: string | null = null;
  if (misleading) {
    const alike =
      damage.ratio === 1
        ? "the same vehicle damage"
        : damage.shared.length > 0
          ? "similar vehicle damage"
          : "a similar accident type";
    const issues = [
      ...(claim.liabilityStatus === "Disputed" ? ["disputed liability"] : []),
      ...claim.contradictions.map((issue) => issue.label),
    ];
    whyNot = `${claim.id} has ${alike}, but the historical case involved ${sentenceList(issues)}. Therefore, it should not be treated as an equivalent case.`;
  } else if (!relevant) {
    const reasons = [
      ...(sameType
        ? []
        : [
            `it was a ${claim.accidentType.toLowerCase()} claim rather than ${input.accidentType.toLowerCase()}, so the cause of loss is different`,
          ]),
      ...(sameType && circumstance !== claim.circumstance
        ? [`the circumstances were different (${claim.circumstance.toLowerCase()})`]
        : []),
      ...(damage.shared.length === 0 ? ["there is no overlapping vehicle damage"] : []),
      ...(claim.policyType === "Unknown" || input.policyType === claim.policyType
        ? []
        : [`it was under a ${claim.policyType} policy`]),
    ];
    whyNot = `${claim.id} scores only ${score}% because ${sentenceList(reasons.length > 0 ? reasons : ["too few attributes line up"])}. It is not a relevant precedent for this claim.`;
  }

  return {
    claim,
    score,
    relevance:
      score >= STRONG_THRESHOLD ? "strong" : score >= RELEVANCE_THRESHOLD ? "moderate" : "low",
    misleading,
    factors,
    similarities,
    differences,
    whyNot,
    comparison: buildComparison(ctx, claim),
  };
}

export function analyzeClaim(
  input: ClaimInput,
  historicalClaims: HistoricalClaim[],
  analyzedAt: string,
): AnalysisResult {
  const ctx: ClaimContext = {
    input,
    circumstance: deriveCircumstance(input),
    location: input.location?.trim() || detectLocation(input.description),
  };

  const scored = historicalClaims
    .map((claim) => buildMatch(ctx, claim))
    .toSorted((a, b) => b.score - a.score || a.claim.id.localeCompare(b.claim.id));

  const relevant = scored.filter((match) => match.score >= RELEVANCE_THRESHOLD);
  const noMatch = relevant.length === 0;

  // Cards: the two best precedents, plus the closest claim of a different accident
  // type as a contrast case that shows why it is NOT relevant.
  const top = relevant.slice(0, 2);
  const contrast = scored.find(
    (match) => match.score < RELEVANCE_THRESHOLD && match.claim.accidentType !== input.accidentType,
  );
  const matches: ClaimMatch[] = noMatch
    ? []
    : [
        ...top.map((match) => ({ ...match, role: "match" as const })),
        ...(contrast ? [{ ...contrast, role: "contrast" as const }] : []),
      ];

  const contradictions = findContradictions(input);
  const precedents = top.map((match) => match.claim);
  const evidenceGaps = buildEvidenceGaps(input, precedents);
  const topMatch = top[0];
  const flaggedCount = top.filter((match) => match.misleading).length;

  let statusLabel = "Relevant precedents found";
  let statusTone: AnalysisResult["statusTone"] = "success";
  if (noMatch) {
    statusLabel = "No sufficiently relevant precedent";
    statusTone = "neutral";
  } else if (topMatch?.misleading) {
    statusLabel = "Review required: top match may mislead";
    statusTone = "warning";
  } else if (flaggedCount > 0) {
    statusLabel = `Precedent found, ${flaggedCount} flagged for caution`;
    statusTone = "info";
  }

  return {
    input,
    analyzedAt,
    circumstance: ctx.circumstance,
    location: ctx.location,
    statusLabel,
    statusTone,
    noMatch,
    matchCount: relevant.length,
    claimsCompared: historicalClaims.length,
    threshold: RELEVANCE_THRESHOLD,
    matches,
    closestCases: noMatch
      ? scored.slice(0, 3).map((match) => ({
          claimId: match.claim.id,
          score: match.score,
          summary: match.claim.damageDescription,
          reasons: match.differences,
        }))
      : [],
    allScores: scored.map((match) => ({
      claimId: match.claim.id,
      score: match.score,
      accidentType: match.claim.accidentType,
    })),
    evidenceGaps,
    contradictions,
    precedentContradictions: top.flatMap((match) =>
      match.claim.contradictions.map((issue) => ({ claimId: match.claim.id, ...issue })),
    ),
    recommendations: buildRecommendations(input, evidenceGaps, matches, contradictions, noMatch),
    traceability: buildTraceability(evidenceGaps, matches),
  };
}
