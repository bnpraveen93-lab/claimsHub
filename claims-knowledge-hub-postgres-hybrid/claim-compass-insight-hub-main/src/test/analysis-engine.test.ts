import { describe, expect, it } from "vitest";

import { analyzeClaim } from "@/lib/analysis-engine";
import { DEMO_SCENARIOS, fetchHistoricalClaims } from "@/lib/claims-api";

async function run(scenarioId: string) {
  const scenario = DEMO_SCENARIOS.find((item) => item.id === scenarioId);
  if (!scenario) throw new Error(`Unknown scenario ${scenarioId}`);
  return analyzeClaim(scenario.claim, await fetchHistoricalClaims(), "2026-01-01T00:00:00.000Z");
}

describe("ClaimIQ matching", () => {
  it("preloads eight historical claims and three demo scenarios", async () => {
    expect(await fetchHistoricalClaims()).toHaveLength(8);
    expect(DEMO_SCENARIOS).toHaveLength(3);
  });

  it("scores the sample claim 92% / 81% / 12% against HC-001, HC-004 and HC-003", async () => {
    const result = await run("strong-match");
    expect(result.matches.map((m) => [m.claim.id, m.score, m.role])).toEqual([
      ["HC-001", 92, "match"],
      ["HC-004", 81, "match"],
      ["HC-003", 12, "contrast"],
    ]);
    expect(result.matchCount).toBe(2);
  });

  it("flags HC-004 as potentially misleading and explains why", async () => {
    const result = await run("strong-match");
    const hc004 = result.matches.find((m) => m.claim.id === "HC-004");
    expect(hc004?.misleading).toBe(true);
    expect(hc004?.whyNot).toBe(
      "HC-004 has similar vehicle damage, but the historical case involved disputed liability and conflicting witness evidence. Therefore, it should not be treated as an equivalent case.",
    );
    expect(result.matches.find((m) => m.claim.id === "HC-001")?.misleading).toBe(false);
  });

  it("separates missing evidence from evidence that was simply not provided", async () => {
    const result = await run("strong-match");
    expect(result.evidenceGaps.map((g) => [g.type, g.status])).toEqual([
      ["Accident Report", "Missing"],
      ["Vehicle Photos", "Available"],
      ["Repair Estimate", "Missing"],
      ["Police Report", "Not provided"],
    ]);
    expect(result.contradictions).toHaveLength(0);
  });

  it("puts the misleading precedent on top in the disputed-liability scenario", async () => {
    const result = await run("misleading-match");
    expect(result.matches[0]?.claim.id).toBe("HC-004");
    expect(result.matches[0]?.misleading).toBe(true);
    expect(result.statusTone).toBe("warning");
    expect(result.contradictions.length).toBeGreaterThan(0);
  });

  it("never forces a match for the flood claim", async () => {
    const result = await run("no-match");
    expect(result.noMatch).toBe(true);
    expect(result.matchCount).toBe(0);
    expect(result.matches).toHaveLength(0);
    expect(result.closestCases.every((c) => c.score < result.threshold)).toBe(true);
    expect(result.recommendations[0]?.id).toBe("collect-more-evidence");
  });

  it("does not score an unknown historical policy as a policy mismatch", async () => {
    const scenario = DEMO_SCENARIOS[0];
    const claim = (await fetchHistoricalClaims())[0];
    if (!scenario || !claim) throw new Error("Missing test fixture");

    const result = analyzeClaim(
      scenario.claim,
      [{ ...claim, policyType: "Unknown" }],
      "2026-01-01T00:00:00.000Z",
    );
    const policyFactor = result.matches[0]?.factors.find((factor) => factor.key === "policy");

    expect(policyFactor).toMatchObject({ weight: 0, earned: 0, note: "Policy type not recorded" });
    expect(result.matches[0]?.differences).toContain("Historical policy type not recorded");
    expect(result.matches[0]?.differences.join(" ")).not.toContain("Different policy type");
  });

  it("only cites documents that exist on a historical claim", async () => {
    const claims = await fetchHistoricalClaims();
    const known = new Set(claims.flatMap((c) => c.evidence.map((d) => `${c.id} / ${d.ref}`)));
    for (const id of ["strong-match", "misleading-match", "no-match"]) {
      const result = await run(id);
      const cited = [
        ...result.recommendations.flatMap((r) => r.sources),
        ...result.traceability
          .filter((t) => t.documentRef !== null)
          .map((t) => `${t.claimId} / ${t.documentRef}`),
      ];
      for (const ref of cited) expect(known.has(ref)).toBe(true);
    }
  });
});
