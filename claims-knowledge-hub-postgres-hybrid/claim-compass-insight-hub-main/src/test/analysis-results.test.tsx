import { act } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";

import { AnalysisResults } from "@/components/claimiq/analysis-results";
import { ClaimWorkspaceProvider } from "@/components/claimiq/workspace-context";
import { analyzeClaim } from "@/lib/analysis-engine";
import { DEMO_SCENARIOS } from "@/lib/claims-api";

describe("enterprise AI analysis results", () => {
  it("separates historical outcomes from proposed investigations and renders citations", () => {
    const scenario = DEMO_SCENARIOS[0];
    if (!scenario) throw new Error("Missing demo scenario");
    const citation = {
      evidenceId: 7,
      claimNumber: "CLM-HIST-7",
      sourceReference: "POLICE-REPORT-7",
      documentType: "Police Report",
      excerpt: "The rear impact is recorded.",
    };
    const result = {
      ...analyzeClaim(scenario.claim, [], "2026-01-01T00:00:00.000Z"),
      aiAnalysis: {
        generated: true,
        model: "test-model",
        summary: "Review the cited historical evidence.",
        retrievedClaims: [
          {
            claimNumber: "CLM-HIST-7",
            status: "RESOLVED",
            lossType: "AUTO_COLLISION",
            description: "Rear impact with bumper damage.",
            outcome: "Settled after assessment.",
            evidence: [citation],
          },
        ],
        similarities: [{ text: "Both records describe rear impacts.", citations: [citation] }],
        materialDifferences: [],
        contradictions: [],
        missingInformation: [],
        recommendations: [
          {
            title: "Obtain repair estimate",
            rationale: "Confirm the extent of the reported damage.",
            citations: [citation],
          },
        ],
        uncertainty: "Only one related case was retrieved.",
      },
    };

    const container = document.createElement("div");
    document.body.appendChild(container);
    const root = createRoot(container);
    const queryClient = new QueryClient();
    Object.defineProperty(globalThis, "IS_REACT_ACT_ENVIRONMENT", {
      configurable: true,
      value: true,
    });
    try {
      act(() => {
        root.render(
          <QueryClientProvider client={queryClient}>
            <ClaimWorkspaceProvider>
              <AnalysisResults result={result} />
            </ClaimWorkspaceProvider>
          </QueryClientProvider>,
        );
      });

      expect(
        container.querySelector('[aria-label="Retrieved historical outcomes"]'),
      ).not.toBeNull();
      expect(container.textContent).toContain(
        "These are past case outcomes, not proposed actions for the current claim.",
      );
      expect(container.textContent).toContain("Proposed investigation options");
      expect(container.textContent).toContain("Settled after assessment.");
      expect(container.textContent).toContain("POLICE-REPORT-7");
      expect(container.textContent).toContain("Only one related case was retrieved.");
    } finally {
      act(() => root.unmount());
      queryClient.clear();
      container.remove();
    }
  });
});
