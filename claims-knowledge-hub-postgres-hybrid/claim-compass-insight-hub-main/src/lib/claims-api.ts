import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";

import demoScenariosJson from "@/data/demo-scenarios.json";
import historicalClaimsJson from "@/data/historical-claims.json";

import { analyzeClaim } from "./analysis-engine";
import {
  DAMAGE_OPTIONS,
  aiAnalysisSchema,
  demoScenarioSchema,
  historicalClaimSchema,
  type AnalysisResult,
  type AccidentType,
  type ClaimInput,
  type DemoScenario,
  type EvidenceDocument,
  type HistoricalPolicyType,
  type HistoricalClaim,
  type LiabilityStatus,
} from "./claim-types";

/**
 * The single place the UI talks to for claim data.
 *
 * It reads either the bundled mock JSON or the Spring API and runs the same
 * local matching engine against whichever historical claims were loaded.
 */

const MOCK_CLAIMS: HistoricalClaim[] = z.array(historicalClaimSchema).parse(historicalClaimsJson);

const backendClaimSchema = z.object({
  id: z.number(),
  claimNumber: z.string(),
  lossType: z.string(),
  description: z.string(),
  location: z.string().nullish(),
  lossDate: z.string().nullish(),
  vehicleMake: z.string().nullish(),
  vehicleModel: z.string().nullish(),
  vehicleYear: z.number().nullish(),
  damageType: z.string().nullish(),
  liabilityStatus: z.string().nullish(),
  coverageType: z.string().nullish(),
  status: z.string(),
  outcome: z.string().nullish(),
  settlementMin: z.number().nullish(),
  settlementMax: z.number().nullish(),
  resolutionDays: z.number().nullish(),
  investigationNotes: z.string().nullish(),
  coverageRationale: z.string().nullish(),
  sourceReference: z.string().nullish(),
  synthetic: z.boolean(),
});
const backendClaimsSchema = z.array(backendClaimSchema);
export type BackendClaim = z.infer<typeof backendClaimSchema>;

const createClaimRequestSchema = z.object({
  claimNumber: z.string().trim().min(1),
  lossType: z.string().trim().min(1),
  description: z.string().trim().min(15).max(2000),
  location: z.string().optional(),
  lossDate: z.string().optional(),
  vehicleMake: z.string().optional(),
  vehicleModel: z.string().optional(),
  vehicleYear: z.number().int().optional(),
  damageType: z.string().optional(),
  liabilityStatus: z.string().optional(),
  coverageType: z.string().optional(),
});
export type CreateClaimRequest = z.infer<typeof createClaimRequestSchema>;

const similarClaimRequestSchema = z.object({
  lossType: z.string().trim().min(1),
  description: z.string().trim().min(1),
  location: z.string().optional(),
  vehicleMake: z.string().optional(),
  vehicleModel: z.string().optional(),
  vehicleYear: z.number().int().optional(),
  damageType: z.string().optional(),
  liabilityStatus: z.string().optional(),
  coverageType: z.string().optional(),
  limit: z.number().int().min(1).max(20).optional(),
});
export type SimilarClaimRequest = z.infer<typeof similarClaimRequestSchema>;

const backendEvidenceSchema = z.object({
  id: z.number(),
  claimId: z.number(),
  documentType: z.string(),
  title: z.string(),
  sourceReference: z.string(),
  excerpt: z.string().nullish(),
});

const dashboardMetricsSchema = z.object({
  totalClaims: z.number(),
  openClaims: z.number(),
  resolvedClaims: z.number(),
  averageResolutionDays: z.number(),
  historicalSettlementBand: z.object({ min: z.number(), max: z.number() }),
  syntheticDataset: z.boolean(),
});
export type DashboardMetrics = z.infer<typeof dashboardMetricsSchema>;

const similarClaimsResponseSchema = z.object({
  method: z.string(),
  syntheticDataset: z.boolean(),
  disclaimer: z.string(),
  matches: z.array(
    z.object({
      claim: backendClaimSchema,
      similarityPercent: z.number(),
      matchedFactors: z.array(z.string()),
      materialDifferences: z.array(z.string()),
      evidenceReference: z.string().nullish(),
    }),
  ),
});
export type SimilarClaimsResponse = z.infer<typeof similarClaimsResponseSchema>;

const analyticsResponseSchema = z.object({
  resolvedClaims: z.number(),
  outcomes: z.record(z.string(), z.number()),
  syntheticDataset: z.boolean(),
});
export type AnalyticsResponse = z.infer<typeof analyticsResponseSchema>;

const assistantResponseSchema = z.object({
  answer: z.string(),
  mode: z.string(),
  disclaimer: z.string(),
  historicalClaimsAvailable: z.number().optional(),
  claimNumber: z.string().optional(),
  historicalFacts: z.record(z.string(), z.string()).optional(),
});
export type AssistantResponse = z.infer<typeof assistantResponseSchema>;

const backendHealthSchema = z.object({ status: z.string() });

export const DEMO_SCENARIOS: DemoScenario[] = z.array(demoScenarioSchema).parse(demoScenariosJson);

function apiBaseUrl(): string | null {
  const value: unknown = import.meta.env["VITE_CLAIMIQ_API_URL"];
  return typeof value === "string" && value.length > 0 ? value.replace(/\/$/, "") : null;
}

function requireApiBaseUrl(): string {
  const base = apiBaseUrl();
  if (base === null) {
    throw new Error("Set VITE_CLAIMIQ_API_URL to connect to the backend.");
  }
  return base;
}

async function apiRequest<T>(path: string, schema: z.ZodType<T>, init?: RequestInit): Promise<T> {
  const response = await fetch(`${requireApiBaseUrl()}${path}`, init);
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Backend request ${path} failed (HTTP ${response.status}): ${detail}`);
  }
  return schema.parse(await response.json());
}

export function isUsingMockData(): boolean {
  return apiBaseUrl() === null;
}

function mapAccidentType(lossType: string): AccidentType {
  const normalized = lossType.toUpperCase();
  if (normalized.includes("COLLISION")) return "Collision";
  if (normalized.includes("FLOOD")) return "Flood";
  if (normalized.includes("THEFT")) return "Theft";
  if (normalized.includes("FIRE")) return "Fire";
  return "Other";
}

function mapPolicyType(coverageType: string | null | undefined): HistoricalPolicyType {
  const normalized = coverageType?.toLowerCase() ?? "";
  if (normalized.includes("comprehensive")) return "Comprehensive";
  if (normalized.includes("third party")) return "Third Party";
  if (normalized.includes("own damage")) return "Own Damage";
  return "Unknown";
}

function mapLiabilityStatus(value: string | null | undefined): LiabilityStatus | "Not Applicable" {
  const normalized = value?.toLowerCase() ?? "";
  if (!normalized || normalized.includes("not applicable")) return "Not Applicable";
  if (normalized.includes("disput") || normalized.includes("shared")) return "Disputed";
  if (normalized.includes("accepted") || normalized.includes("established")) return "Established";
  return "Under Investigation";
}

function mapDamage(value: string | null | undefined): string[] {
  const normalized = value?.toLowerCase() ?? "";
  const aliases: Record<string, string[]> = {
    "Front bumper": ["front bumper"],
    Headlight: ["headlight", "head lamp"],
    Bonnet: ["bonnet", "hood"],
    Grille: ["grille"],
    Windshield: ["windshield", "windscreen"],
    Door: ["door"],
    "Side mirror": ["side mirror", "wing mirror"],
    "Rear bumper": ["rear bumper"],
    "Tail light": ["tail light", "tail lamp"],
    Engine: ["engine"],
    Transmission: ["transmission", "gearbox"],
    Interior: ["interior"],
    "Electrical system": ["electrical system", "wiring harness"],
    Fender: ["fender"],
    "Side panel": ["side panel"],
    "Radiator support": ["radiator support"],
    Trunk: ["trunk", "boot"],
  };
  return DAMAGE_OPTIONS.filter((part) =>
    (aliases[part] ?? [part.toLowerCase()]).some((alias) => normalized.includes(alias)),
  );
}

function mapCircumstance(
  lossType: string,
  description: string,
  damageType: string | null | undefined,
): string {
  const normalized = `${description} ${damageType ?? ""}`.toLowerCase();
  if (lossType.toUpperCase().includes("FLOOD")) return "Flood damage";
  if (lossType.toUpperCase().includes("THEFT")) return "Vehicle theft";
  if (lossType.toUpperCase().includes("FIRE")) return "Fire damage";
  if (lossType.toUpperCase().includes("GLASS")) return "Windshield damage";
  if (normalized.includes("rear")) return "Rear-end impact";
  if (normalized.includes("side")) return "Side impact";
  if (normalized.includes("front")) return "Front-end impact";
  return "Loss investigation";
}

function mapEvidenceType(value: string): EvidenceDocument["type"] {
  if (value.toUpperCase() === "INVESTIGATION_NOTE") return "Investigation Note";
  if (
    value === "Accident Report" ||
    value === "Vehicle Photos" ||
    value === "Repair Estimate" ||
    value === "Police Report" ||
    value === "Witness Statement" ||
    value === "Survey Report" ||
    value === "Fire Report"
  ) {
    return value;
  }
  throw new Error(`Unsupported backend evidence type: ${value}`);
}

function mapHistoricalContradictions(
  claim: z.infer<typeof backendClaimSchema>,
  evidence: EvidenceDocument[],
): HistoricalClaim["contradictions"] {
  const conflictPattern =
    /conflict|conflicting|opposing accounts|descriptions differ|verify (?:the )?(?:side|damage)|does not match|not visibly damaged/i;
  const source = [claim.investigationNotes, ...evidence.map((item) => item.finding)].find(
    (text) => text && conflictPattern.test(text),
  );
  if (!source) return [];
  const evidenceRef = evidence.find((item) => item.finding === source)?.ref;
  return [
    {
      label: "Historical record flags conflicting information",
      detail: source,
      ref: evidenceRef ?? claim.sourceReference ?? null,
    },
  ];
}

async function fetchBackendEvidence(claimId: number): Promise<EvidenceDocument[]> {
  const evidence = await apiRequest(
    `/api/claims/${claimId}/evidence`,
    z.array(backendEvidenceSchema),
  );
  return evidence.map((item) => ({
    ref: item.sourceReference,
    type: mapEvidenceType(item.documentType),
    finding: item.excerpt ?? item.title,
  }));
}

function mapBackendClaim(
  claim: z.infer<typeof backendClaimSchema>,
  evidence: EvidenceDocument[],
): HistoricalClaim {
  const outcomeDetail = [claim.investigationNotes, claim.coverageRationale]
    .filter((value): value is string => Boolean(value))
    .join(" ");

  return historicalClaimSchema.parse({
    id: claim.claimNumber,
    dateOfLoss: claim.lossDate ?? null,
    location: claim.location ?? "Unknown",
    vehicle:
      [claim.vehicleMake, claim.vehicleModel, claim.vehicleYear]
        .filter((value) => value !== null && value !== undefined)
        .join(" ") || "Unknown",
    accidentType: mapAccidentType(claim.lossType),
    circumstance: mapCircumstance(claim.lossType, claim.description, claim.damageType),
    policyType: mapPolicyType(claim.coverageType),
    damage: mapDamage(`${claim.damageType ?? ""} ${claim.description}`),
    damageDescription: claim.description,
    liabilityStatus: mapLiabilityStatus(claim.liabilityStatus),
    outcome: claim.outcome ?? claim.status,
    outcomeDetail: outcomeDetail || claim.status,
    investigationDays: claim.resolutionDays ?? null,
    contradictions: mapHistoricalContradictions(claim, evidence),
    evidence,
    lessons: claim.investigationNotes ? [claim.investigationNotes] : [],
  });
}

export async function fetchHistoricalClaims(): Promise<HistoricalClaim[]> {
  const base = apiBaseUrl();
  if (base === null) return MOCK_CLAIMS;
  const claims = await apiRequest("/api/claims?status=RESOLVED", backendClaimsSchema);
  return Promise.all(
    claims
      .filter((claim) => claim.status.toUpperCase() === "RESOLVED")
      .map(async (claim) => mapBackendClaim(claim, await fetchBackendEvidence(claim.id))),
  );
}

export function listClaims(filters: { status?: string; lossType?: string } = {}) {
  const params = new URLSearchParams();
  if (filters.status) params.set("status", filters.status);
  if (filters.lossType) params.set("lossType", filters.lossType);
  const query = params.size > 0 ? `?${params.toString()}` : "";
  return apiRequest(`/api/claims${query}`, backendClaimsSchema);
}

export function getClaim(id: number) {
  return apiRequest(`/api/claims/${id}`, backendClaimSchema);
}

export function getClaimEvidence(id: number) {
  return apiRequest(`/api/claims/${id}/evidence`, z.array(backendEvidenceSchema));
}

export function createClaim(input: CreateClaimRequest) {
  const payload = createClaimRequestSchema.parse(input);
  return apiRequest("/api/claims", backendClaimSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function findSimilarClaims(input: SimilarClaimRequest) {
  const payload = similarClaimRequestSchema.parse(input);
  return apiRequest("/api/claims/similar", similarClaimsResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export function getDashboardMetrics() {
  return apiRequest("/api/dashboard", dashboardMetricsSchema);
}

export function getOutcomeAnalytics() {
  return apiRequest("/api/analytics/outcomes", analyticsResponseSchema);
}

export function getBackendHealth() {
  return apiRequest("/actuator/health", backendHealthSchema);
}

export function askAssistant(input: { question: string; claimId?: number }) {
  const payload = z
    .object({ question: z.string().trim().min(1), claimId: z.number().int().positive().optional() })
    .parse(input);
  return apiRequest("/api/ai/ask", assistantResponseSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

const claimsAiRequestSchema = z.object({
  description: z.string().trim().min(15).max(2000),
  accidentType: z.string().trim().min(1),
  policyType: z.string().trim().min(1),
  liabilityStatus: z.string().trim().min(1),
  location: z.string().optional(),
  vehicleMake: z.string().optional(),
  vehicleModel: z.string().optional(),
  vehicleYear: z.number().int().optional(),
  damage: z.array(z.string()),
  evidence: z.array(z.string()),
});

function requestEnterpriseAnalysis(input: ClaimInput) {
  const payload = claimsAiRequestSchema.parse({
    description: input.description,
    accidentType: input.accidentType,
    policyType: input.policyType,
    liabilityStatus: input.liabilityStatus,
    location: input.location,
    vehicleMake: input.vehicleMake,
    vehicleModel: input.vehicleModel,
    vehicleYear: input.vehicleYear,
    damage: input.damage,
    evidence: input.evidence,
  });
  return apiRequest("/api/ai/analyze", aiAnalysisSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function requestClaimAnalysis(input: ClaimInput): Promise<AnalysisResult> {
  const claims = await fetchHistoricalClaims();
  if (isUsingMockData()) {
    // A short pause so the adjuster sees that an analysis ran.
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  const analysis = analyzeClaim(input, claims, new Date().toISOString());
  if (isUsingMockData()) return analysis;
  try {
    const aiAnalysis = await requestEnterpriseAnalysis(input);
    return { ...analysis, aiAnalysis };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { ...analysis, aiError: error.message };
  }
}

export const historicalClaimsQueryOptions = queryOptions({
  queryKey: ["historical-claims"],
  queryFn: fetchHistoricalClaims,
  staleTime: Infinity,
});
