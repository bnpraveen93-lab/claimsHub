package com.example.claimshub.dto;

import java.util.List;

public record ClaimsAiResponse(
    boolean generated,
    String model,
    String summary,
    List<RetrievedClaim> retrievedClaims,
    List<Finding> similarities,
    List<Finding> materialDifferences,
    List<Finding> contradictions,
    List<String> missingInformation,
    List<Recommendation> recommendations,
    String uncertainty
) {
    public record RetrievedClaim(
        String claimNumber,
        String status,
        String lossType,
        String description,
        String outcome,
        List<Citation> evidence
    ) {}

    public record Finding(String text, List<Citation> citations) {}

    public record Recommendation(String title, String rationale, List<Citation> citations) {}

    public record Citation(Long evidenceId, String claimNumber, String sourceReference,
                           String documentType, String excerpt) {}
}
