import { z } from "zod";

/**
 * Shared data contract for ClaimIQ.
 * Every shape here is plain JSON, so a Python FastAPI backend can mirror these
 * schemas as Pydantic models and the frontend keeps validating responses.
 */

export const ACCIDENT_TYPES = ["Collision", "Flood", "Theft", "Fire", "Other"] as const;
export const POLICY_TYPES = ["Comprehensive", "Third Party", "Own Damage"] as const;
export const HISTORICAL_POLICY_TYPES = [...POLICY_TYPES, "Unknown"] as const;
export const LIABILITY_STATUSES = ["Under Investigation", "Established", "Disputed"] as const;
export const EVIDENCE_TYPES = [
  "Accident Report",
  "Vehicle Photos",
  "Repair Estimate",
  "Police Report",
] as const;
export const DAMAGE_OPTIONS = [
  "Front bumper",
  "Headlight",
  "Bonnet",
  "Grille",
  "Windshield",
  "Door",
  "Side mirror",
  "Rear bumper",
  "Tail light",
  "Engine",
  "Transmission",
  "Interior",
  "Electrical system",
  "Fender",
  "Side panel",
  "Radiator support",
  "Trunk",
] as const;

export const accidentTypeSchema = z.enum(ACCIDENT_TYPES);
export const policyTypeSchema = z.enum(POLICY_TYPES);
export const historicalPolicyTypeSchema = z.enum(HISTORICAL_POLICY_TYPES);
export const liabilityStatusSchema = z.enum(LIABILITY_STATUSES);
export const evidenceTypeSchema = z.enum(EVIDENCE_TYPES);
export const documentTypeSchema = z.enum([
  ...EVIDENCE_TYPES,
  "Investigation Note",
  "Witness Statement",
  "Survey Report",
  "Fire Report",
]);
export const toneSchema = z.enum(["success", "warning", "critical", "info", "neutral"]);

export type AccidentType = z.infer<typeof accidentTypeSchema>;
export type PolicyType = z.infer<typeof policyTypeSchema>;
export type HistoricalPolicyType = z.infer<typeof historicalPolicyTypeSchema>;
export type LiabilityStatus = z.infer<typeof liabilityStatusSchema>;
export type EvidenceType = z.infer<typeof evidenceTypeSchema>;
export type Tone = z.infer<typeof toneSchema>;

export const evidenceDocumentSchema = z.object({
  ref: z.string(),
  type: documentTypeSchema,
  finding: z.string(),
});
export type EvidenceDocument = z.infer<typeof evidenceDocumentSchema>;

export const historicalContradictionSchema = z.object({
  label: z.string(),
  detail: z.string(),
  ref: z.string().nullable(),
});

export const historicalClaimSchema = z.object({
  id: z.string(),
  dateOfLoss: z.string().nullable(),
  location: z.string(),
  vehicle: z.string(),
  accidentType: accidentTypeSchema,
  circumstance: z.string(),
  policyType: historicalPolicyTypeSchema,
  damage: z.array(z.string()),
  damageDescription: z.string(),
  liabilityStatus: z.enum([...LIABILITY_STATUSES, "Not Applicable"]),
  outcome: z.string(),
  outcomeDetail: z.string(),
  investigationDays: z.number().nullable(),
  contradictions: z.array(historicalContradictionSchema),
  evidence: z.array(evidenceDocumentSchema),
  lessons: z.array(z.string()),
});
export type HistoricalClaim = z.infer<typeof historicalClaimSchema>;

export const claimInputSchema = z.object({
  referenceId: z.string().trim().min(1),
  description: z.string().trim().min(15),
  accidentType: accidentTypeSchema,
  policyType: policyTypeSchema,
  location: z.string().trim().optional(),
  vehicleMake: z.string().trim().optional(),
  vehicleModel: z.string().trim().optional(),
  vehicleYear: z.preprocess(
    (value) =>
      value === undefined || value === null || (typeof value === "string" && value.trim() === "")
        ? undefined
        : typeof value === "string"
          ? Number(value)
          : value,
    z.number().int().min(1886).max(2100).optional(),
  ),
  damage: z.array(z.string()),
  liabilityStatus: liabilityStatusSchema,
  evidence: z.array(evidenceTypeSchema),
});
export type ClaimInput = z.infer<typeof claimInputSchema>;

export const demoScenarioSchema = z.object({
  id: z.string(),
  title: z.string(),
  summary: z.string(),
  expectation: z.string(),
  claim: claimInputSchema,
});
export type DemoScenario = z.infer<typeof demoScenarioSchema>;

export const scoreFactorSchema = z.object({
  key: z.string(),
  label: z.string(),
  weight: z.number(),
  earned: z.number(),
  note: z.string(),
});
export type ScoreFactor = z.infer<typeof scoreFactorSchema>;

export const comparisonRowSchema = z.object({
  attribute: z.string(),
  newValue: z.string(),
  historicalValue: z.string(),
  assessment: z.string(),
  tone: toneSchema,
});
export type ComparisonRow = z.infer<typeof comparisonRowSchema>;

export const claimMatchSchema = z.object({
  claim: historicalClaimSchema,
  score: z.number(),
  relevance: z.enum(["strong", "moderate", "low"]),
  role: z.enum(["match", "contrast"]),
  misleading: z.boolean(),
  factors: z.array(scoreFactorSchema),
  similarities: z.array(z.string()),
  differences: z.array(z.string()),
  whyNot: z.string().nullable(),
  comparison: z.array(comparisonRowSchema),
});
export type ClaimMatch = z.infer<typeof claimMatchSchema>;

export const evidenceGapSchema = z.object({
  type: evidenceTypeSchema,
  status: z.enum(["Available", "Missing", "Not provided"]),
  required: z.boolean(),
  note: z.string(),
  precedentRefs: z.array(z.string()),
});
export type EvidenceGap = z.infer<typeof evidenceGapSchema>;

export const claimContradictionSchema = z.object({ title: z.string(), detail: z.string() });
export type ClaimContradiction = z.infer<typeof claimContradictionSchema>;

export const precedentContradictionSchema = z.object({
  claimId: z.string(),
  label: z.string(),
  detail: z.string(),
  ref: z.string().nullable(),
});

export const recommendationSchema = z.object({
  id: z.string(),
  title: z.string(),
  why: z.string(),
  priority: z.enum(["High", "Medium", "Standard"]),
  sources: z.array(z.string()),
});
export type Recommendation = z.infer<typeof recommendationSchema>;

export const traceItemSchema = z.object({
  finding: z.string(),
  claimId: z.string().nullable(),
  documentRef: z.string().nullable(),
  documentType: z.string().nullable(),
  basis: z.enum(["Historical document", "Submitted claim form"]),
});
export type TraceItem = z.infer<typeof traceItemSchema>;

export const closestCaseSchema = z.object({
  claimId: z.string(),
  score: z.number(),
  summary: z.string(),
  reasons: z.array(z.string()),
});

export const sourceCitationSchema = z.object({
  evidenceId: z.number(),
  claimNumber: z.string(),
  sourceReference: z.string(),
  documentType: z.string(),
  excerpt: z.string().nullable(),
});

export const aiFindingSchema = z.object({
  text: z.string(),
  citations: z.array(sourceCitationSchema),
});

export const aiAnalysisSchema = z.object({
  generated: z.boolean(),
  model: z.string(),
  summary: z.string(),
  retrievedClaims: z.array(
    z.object({
      claimNumber: z.string(),
      status: z.string(),
      lossType: z.string(),
      description: z.string(),
      outcome: z.string(),
      evidence: z.array(sourceCitationSchema),
    }),
  ),
  similarities: z.array(aiFindingSchema),
  materialDifferences: z.array(aiFindingSchema),
  contradictions: z.array(aiFindingSchema),
  missingInformation: z.array(z.string()),
  recommendations: z.array(
    z.object({
      title: z.string(),
      rationale: z.string(),
      citations: z.array(sourceCitationSchema),
    }),
  ),
  uncertainty: z.string(),
});
export type AiAnalysis = z.infer<typeof aiAnalysisSchema>;

export const analysisResultSchema = z.object({
  input: claimInputSchema,
  analyzedAt: z.string(),
  circumstance: z.string(),
  location: z.string().nullable(),
  statusLabel: z.string(),
  statusTone: toneSchema,
  noMatch: z.boolean(),
  matchCount: z.number(),
  claimsCompared: z.number(),
  threshold: z.number(),
  matches: z.array(claimMatchSchema),
  closestCases: z.array(closestCaseSchema),
  allScores: z.array(
    z.object({ claimId: z.string(), score: z.number(), accidentType: accidentTypeSchema }),
  ),
  evidenceGaps: z.array(evidenceGapSchema),
  contradictions: z.array(claimContradictionSchema),
  precedentContradictions: z.array(precedentContradictionSchema),
  recommendations: z.array(recommendationSchema),
  traceability: z.array(traceItemSchema),
  aiAnalysis: aiAnalysisSchema.optional(),
  aiError: z.string().optional(),
});
export type AnalysisResult = z.infer<typeof analysisResultSchema>;
