import { afterEach, describe, expect, it, vi } from "vitest";

import {
  DEMO_SCENARIOS,
  fetchHistoricalClaims,
  listClaims,
  requestClaimAnalysis,
} from "@/lib/claims-api";
import { claimInputSchema } from "@/lib/claim-types";

const backendClaim = {
  id: 21,
  claimNumber: "CLM-TEST-21",
  lossType: "AUTO_COLLISION",
  description: "Rear-end impact with front bumper and headlight damage.",
  location: "Dallas",
  lossDate: "2025-03-12",
  vehicleMake: "Toyota",
  vehicleModel: "Camry",
  vehicleYear: 2022,
  damageType: "Front bumper and headlight",
  liabilityStatus: "Liability accepted",
  coverageType: "Collision",
  status: "RESOLVED",
  outcome: "Settled",
  settlementMin: 4000,
  settlementMax: 5000,
  resolutionDays: 18,
  investigationNotes: "Witness accounts conflict; police report supports the rear impact.",
  coverageRationale: "Collision coverage was active.",
  sourceReference: "IR-21",
  synthetic: true,
};

function jsonResponse(data: unknown): Response {
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("Spring claims API integration", () => {
  it("loads claims and evidence and maps them to the analysis model", async () => {
    vi.stubEnv("VITE_CLAIMIQ_API_URL", "http://localhost:8080");
    const fetchMock = vi.fn<typeof fetch>();
    fetchMock
      .mockResolvedValueOnce(
        jsonResponse([
          backendClaim,
          { ...backendClaim, id: 22, claimNumber: "CLM-OPEN-22", status: "OPEN" },
        ]),
      )
      .mockResolvedValueOnce(
        jsonResponse([
          {
            id: 1,
            claimId: 21,
            documentType: "INVESTIGATION_NOTE",
            title: "Investigation summary",
            sourceReference: "IR-21",
            excerpt: "Police report and photos support the rear impact.",
          },
        ]),
      );
    vi.stubGlobal("fetch", fetchMock);

    const claims = await fetchHistoricalClaims();

    expect(claims).toHaveLength(1);
    expect(claims[0]).toMatchObject({
      id: "CLM-TEST-21",
      accidentType: "Collision",
      policyType: "Unknown",
      liabilityStatus: "Established",
      damage: ["Front bumper", "Headlight"],
      investigationDays: 18,
      evidence: [
        {
          ref: "IR-21",
          type: "Investigation Note",
          finding: "Police report and photos support the rear impact.",
        },
      ],
      contradictions: [
        {
          label: "Historical record flags conflicting information",
          detail: "Witness accounts conflict; police report supports the rear impact.",
          ref: "IR-21",
        },
      ],
    });
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "http://localhost:8080/api/claims?status=RESOLVED",
      "http://localhost:8080/api/claims/21/evidence",
    ]);
  });

  it("accepts an omitted or empty optional vehicle year", () => {
    const sample = DEMO_SCENARIOS[0];
    if (!sample) throw new Error("Missing demo scenario");

    expect(
      claimInputSchema.parse({ ...sample.claim, vehicleYear: "" }).vehicleYear,
    ).toBeUndefined();
    expect(claimInputSchema.parse(sample.claim).vehicleYear).toBeUndefined();
  });

  it("calls the opt-in enterprise analysis endpoint with structured claim details", async () => {
    vi.stubEnv("VITE_CLAIMIQ_API_URL", "http://localhost:8080");
    const aiResponse = {
      generated: true,
      model: "test-model",
      summary: "Review the cited evidence.",
      retrievedClaims: [],
      similarities: [],
      materialDifferences: [],
      contradictions: [],
      missingInformation: [],
      recommendations: [],
      uncertainty: "Limited historical evidence.",
    };
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse([]))
      .mockResolvedValueOnce(jsonResponse(aiResponse));
    vi.stubGlobal("fetch", fetchMock);
    const sample = DEMO_SCENARIOS[0];
    if (!sample) throw new Error("Missing demo scenario");

    const result = await requestClaimAnalysis(sample.claim);

    expect(result.aiAnalysis).toEqual(aiResponse);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "http://localhost:8080/api/claims?status=RESOLVED",
      "http://localhost:8080/api/ai/analyze",
    ]);
    const requestBody = fetchMock.mock.calls[1]?.[1]?.body;
    expect(JSON.parse(String(requestBody))).toMatchObject({
      description: sample.claim.description,
      accidentType: sample.claim.accidentType,
      damage: sample.claim.damage,
      evidence: sample.claim.evidence,
    });
  });

  it("preserves deterministic results and exposes enterprise AI failures", async () => {
    vi.stubEnv("VITE_CLAIMIQ_API_URL", "http://localhost:8080");
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse([]))
      .mockResolvedValueOnce(new Response("AI analysis is disabled.", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    const sample = DEMO_SCENARIOS[0];
    if (!sample) throw new Error("Missing demo scenario");

    const result = await requestClaimAnalysis(sample.claim);

    expect(result.aiAnalysis).toBeUndefined();
    expect(result.aiError).toContain("HTTP 503");
    expect(result.claimsCompared).toBe(0);
    expect(result.noMatch).toBe(true);
  });

  it("passes status and loss-type filters to the backend", async () => {
    vi.stubEnv("VITE_CLAIMIQ_API_URL", "http://localhost:8080");
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(jsonResponse([]));
    vi.stubGlobal("fetch", fetchMock);

    await listClaims({ status: "OPEN", lossType: "AUTO_COLLISION" });

    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:8080/api/claims?status=OPEN&lossType=AUTO_COLLISION",
      undefined,
    );
  });
});
