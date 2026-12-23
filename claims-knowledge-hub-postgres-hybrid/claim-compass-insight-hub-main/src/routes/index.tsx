import { createFileRoute } from "@tanstack/react-router";
import { Loader2, ScanSearch } from "lucide-react";
import { useEffect, useRef } from "react";

import { AnalysisResults } from "@/components/claimiq/analysis-results";
import { ClaimForm } from "@/components/claimiq/claim-form";
import { ScenarioSwitcher } from "@/components/claimiq/scenario-switcher";
import { useClaimWorkspace } from "@/components/claimiq/workspace-context";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "New Claim Analysis | ClaimIQ" },
      {
        name: "description",
        content:
          "Analyze a new insurance claim against historical claims: similarity, differences, evidence gaps and investigation steps.",
      },
      { property: "og:title", content: "New Claim Analysis | ClaimIQ" },
      {
        property: "og:description",
        content:
          "Compare a new claim with historical precedents and see why a match may not be a good one.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: NewClaimAnalysis,
});

function NewClaimAnalysis() {
  const { result, isAnalyzing } = useClaimWorkspace();
  const resultsRef = useRef<HTMLDivElement>(null);
  const analyzedAt = result?.analyzedAt;

  useEffect(() => {
    if (analyzedAt) resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [analyzedAt]);

  return (
    <div className="space-y-6">
      <ScenarioSwitcher />
      <ClaimForm />
      <div ref={resultsRef} className="scroll-mt-28" aria-live="polite">
        {result ? (
          <AnalysisResults result={result} />
        ) : (
          <div className="flex flex-col items-center rounded-xl border border-dashed bg-card/60 px-6 py-12 text-center">
            {isAnalyzing ? (
              <Loader2 className="size-8 animate-spin text-brand" aria-hidden="true" />
            ) : (
              <ScanSearch className="size-8 text-muted-foreground" aria-hidden="true" />
            )}
            <h3 className="mt-3 text-base font-semibold text-foreground">
              {isAnalyzing ? "Comparing with historical claims…" : "Analysis results appear here"}
            </h3>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              {isAnalyzing
                ? "Scoring each historical claim and checking the evidence on file."
                : "Pick a demo scenario above, or fill in the claim and press Analyze Claim."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
