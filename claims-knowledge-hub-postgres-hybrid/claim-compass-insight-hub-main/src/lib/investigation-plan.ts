import type {
  ClaimContradiction,
  ClaimInput,
  ClaimMatch,
  EvidenceGap,
  EvidenceType,
  HistoricalClaim,
  Recommendation,
  TraceItem,
} from "./claim-types";
import { EVIDENCE_TYPES } from "./claim-types";

/**
 * What the adjuster should check next: evidence gaps, contradictions in the
 * submitted claim, the investigation checklist and where each finding comes from.
 * Nothing here decides a claim, and no document is cited unless it exists on a
 * historical claim.
 */

export const FRONT_PARTS = ["Front bumper", "Headlight", "Bonnet", "Grille"];
export const REAR_PARTS = ["Rear bumper", "Tail light"];
export const SIDE_PARTS = ["Door", "Side mirror"];

const REQUIRED_EVIDENCE: Record<ClaimInput["accidentType"], EvidenceType[]> = {
  Collision: ["Accident Report", "Vehicle Photos", "Repair Estimate"],
  Flood: ["Vehicle Photos", "Repair Estimate"],
  Theft: ["Police Report"],
  Fire: ["Vehicle Photos", "Repair Estimate"],
  Other: ["Vehicle Photos"],
};

const EVIDENCE_KEYWORDS: Record<EvidenceType, RegExp> = {
  "Accident Report": /accident report/i,
  "Vehicle Photos": /photo/i,
  "Repair Estimate": /estimate/i,
  "Police Report": /police report/i,
};

export function countIn(damage: string[], parts: string[]): number {
  return damage.filter((item) => parts.includes(item)).length;
}

function docRefs(claim: HistoricalClaim, type: string): string[] {
  return claim.evidence.filter((doc) => doc.type === type).map((doc) => `${claim.id} / ${doc.ref}`);
}

export function findContradictions(input: ClaimInput): ClaimContradiction[] {
  const found: ClaimContradiction[] = [];
  const text = input.description;

  if (
    input.liabilityStatus === "Established" &&
    /disput|denies|denied|contests|conflicting/i.test(text)
  ) {
    found.push({
      title: "Liability status conflicts with the description",
      detail:
        "Liability is recorded as Established, but the accident description says the other party disputes the account.",
    });
  }

  const clauses = text.split(/[.;]|,?\s+but\s+/i);
  for (const type of input.evidence) {
    const keyword = EVIDENCE_KEYWORDS[type];
    const conflicting = clauses.some(
      (clause) =>
        keyword.test(clause) && /pending|awaited|not yet|not been received|missing/i.test(clause),
    );
    if (conflicting) {
      found.push({
        title: `${type} marked available but described as pending`,
        detail: `"${type}" is ticked as available, while the accident description says it has not been received.`,
      });
    }
  }

  if (input.accidentType === "Collision") {
    const front = countIn(input.damage, FRONT_PARTS);
    const rear = countIn(input.damage, REAR_PARTS);
    if (/rear[- ]end/i.test(text) && rear === 0 && front > 0) {
      found.push({
        title: "Described impact does not match the selected damage",
        detail:
          "The description refers to a rear-end impact, but only front-end damage is selected.",
      });
    }
    if (/front[- ]end/i.test(text) && front === 0 && rear > 0) {
      found.push({
        title: "Described impact does not match the selected damage",
        detail:
          "The description refers to a front-end impact, but only rear-end damage is selected.",
      });
    }
  }
  return found;
}

export function buildEvidenceGaps(input: ClaimInput, precedents: HistoricalClaim[]): EvidenceGap[] {
  const required = REQUIRED_EVIDENCE[input.accidentType];
  return EVIDENCE_TYPES.map((type) => {
    const isRequired = required.includes(type);
    const available = input.evidence.includes(type);
    const precedentRefs = precedents.flatMap((claim) => docRefs(claim, type));
    const status = available ? "Available" : isRequired ? "Missing" : "Not provided";
    const note = available
      ? "On file for this claim. Review it before relying on any precedent."
      : isRequired
        ? `Expected for a ${input.accidentType.toLowerCase()} investigation but not on file.`
        : `Not submitted. Not normally required for a ${input.accidentType.toLowerCase()} claim, but request it if liability is questioned.`;
    return { type, status, required: isRequired, note, precedentRefs };
  });
}

export function buildRecommendations(
  input: ClaimInput,
  gaps: EvidenceGap[],
  matches: ClaimMatch[],
  contradictions: ClaimContradiction[],
  noMatch: boolean,
): Recommendation[] {
  const relevant = matches.filter((match) => match.role === "match");
  const gap = (type: EvidenceType) => gaps.find((item) => item.type === type);
  const recs: Recommendation[] = [];

  if (contradictions.length > 0) {
    recs.push({
      id: "resolve-contradictions",
      title: "Resolve the contradictory information in the claim file",
      why: "The submitted details disagree with each other. Until they are reconciled, no historical claim can be compared reliably.",
      priority: "High",
      sources: [],
    });
  }

  if (noMatch) {
    recs.push({
      id: "collect-more-evidence",
      title: "Collect additional evidence before looking for a precedent",
      why: "No historical claim is close enough to guide this investigation, so it has to rest on evidence gathered for this claim alone.",
      priority: "High",
      sources: [],
    });
    recs.push({
      id: "independent-inspection",
      title: "Arrange an independent inspection of the vehicle",
      why: "A surveyor's findings on the cause and extent of damage give you a documented basis where no comparable case exists.",
      priority: "High",
      sources: [],
    });
    recs.push({
      id: "document-cause",
      title: "Document the cause of loss in detail",
      why: `Record exactly how the ${input.accidentType.toLowerCase()} damage happened, including where the vehicle was and whether it was in use. These details decide which past cases could ever be comparable.`,
      priority: "Medium",
      sources: [],
    });
  }

  const report = gap("Accident Report");
  if (report && report.status !== "Available" && (report.required || !noMatch)) {
    recs.push({
      id: "accident-report",
      title: "Obtain the official accident report",
      why:
        report.precedentRefs.length > 0
          ? "Liability cannot be verified without it. In the closest precedent, the accident report was the document that settled liability."
          : "Liability cannot be verified without an official record of what happened.",
      priority: report.required ? "High" : "Medium",
      sources: report.precedentRefs,
    });
  }

  const photos = gap("Vehicle Photos");
  if (photos) {
    recs.push(
      photos.status === "Available"
        ? {
            id: "review-photos",
            title: "Review vehicle photographs",
            why: "Check that the photographed damage is consistent with the described accident, as was done in the precedents cited.",
            priority: "Medium",
            sources: photos.precedentRefs,
          }
        : {
            id: "request-photos",
            title: "Request vehicle photographs",
            why: "Without photographs the reported damage cannot be compared with any historical claim.",
            priority: "High",
            sources: photos.precedentRefs,
          },
    );
  }

  const estimate = gap("Repair Estimate");
  if (estimate) {
    recs.push(
      estimate.status === "Available"
        ? {
            id: "review-estimate",
            title: "Check the repair estimate against the photographs",
            why: "Every line of the estimate should correspond to damage that is visible in the photographs.",
            priority: "Medium",
            sources: estimate.precedentRefs,
          }
        : {
            id: "request-estimate",
            title: "Request the repair estimate",
            why: "It is needed to confirm that the extent of repair work matches the reported damage before the adjuster assesses the claim.",
            priority: estimate.required ? "High" : "Medium",
            sources: estimate.precedentRefs,
          },
    );
  }

  const police = gap("Police Report");
  if (police && police.status === "Missing") {
    recs.push({
      id: "police-report",
      title: "Obtain the police report",
      why: `A police report is the primary record for a ${input.accidentType.toLowerCase()} claim.`,
      priority: "High",
      sources: police.precedentRefs,
    });
  }

  const flagged = relevant.filter((match) => match.misleading);
  if (
    !noMatch &&
    input.accidentType === "Collision" &&
    (input.liabilityStatus !== "Established" || flagged.length > 0 || contradictions.length > 0)
  ) {
    const witnessRefs = relevant.flatMap((match) => docRefs(match.claim, "Witness Statement"));
    const first = flagged[0];
    recs.push({
      id: "verify-liability",
      title: "Verify liability using available witness statements",
      why: first
        ? `Liability is not yet proven for this claim, and ${first.claim.id} shows that near-identical damage can sit alongside conflicting accounts.`
        : "Liability is not yet proven for this claim, so independent accounts are needed before any precedent applies.",
      priority: "High",
      sources: witnessRefs,
    });
  }

  recs.push({
    id: "policy-exclusions",
    title: "Review applicable policy exclusions",
    why: `Check the ${input.policyType} policy wording for exclusions relevant to a ${input.accidentType.toLowerCase()} claim. ClaimIQ does not determine coverage; that decision is yours.`,
    priority: "Standard",
    sources: [],
  });

  return recs;
}

export function buildTraceability(gaps: EvidenceGap[], matches: ClaimMatch[]): TraceItem[] {
  const fromPrecedents: TraceItem[] = matches
    .filter((match) => match.role === "match")
    .flatMap((match) =>
      match.claim.evidence.map((doc) => ({
        finding: doc.finding,
        claimId: match.claim.id,
        documentRef: doc.ref,
        documentType: doc.type,
        basis: "Historical document" as const,
      })),
    );
  const fromForm: TraceItem[] = gaps.map((gap) => ({
    finding:
      gap.status === "Available"
        ? `${gap.type} recorded as available for the new claim.`
        : `${gap.type} is ${gap.status === "Missing" ? "missing from" : "not provided for"} the new claim.`,
    claimId: null,
    documentRef: null,
    documentType: null,
    basis: "Submitted claim form" as const,
  }));
  return [...fromPrecedents, ...fromForm];
}
