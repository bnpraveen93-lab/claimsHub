package com.example.claimshub.dto;

import java.util.List;

public record SimilarClaimResponse(String method, boolean syntheticDataset, String disclaimer, List<Match> matches) {
    public record Match(ClaimResponse claim, double similarityPercent, List<String> matchedFactors,
                        List<String> materialDifferences, String evidenceReference) {}
}
