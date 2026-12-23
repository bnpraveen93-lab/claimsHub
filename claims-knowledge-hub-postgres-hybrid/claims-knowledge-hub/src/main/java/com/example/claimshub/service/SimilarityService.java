package com.example.claimshub.service;

import com.example.claimshub.dto.ClaimResponse;
import com.example.claimshub.dto.SimilarClaimRequest;
import com.example.claimshub.dto.SimilarClaimResponse;
import com.example.claimshub.entity.Claim;
import com.example.claimshub.repository.ClaimRepository;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class SimilarityService {
    private static final Set<String> STOP_WORDS =
        Set.of("with", "from", "that", "this", "were", "when", "into", "after", "front");
    private final ClaimRepository repository;

    public SimilarityService(ClaimRepository repository) {
        this.repository = repository;
    }

    public SimilarClaimResponse findSimilar(SimilarClaimRequest query) {
        int limit = query.limit() == null ? 5 : Math.max(1, Math.min(query.limit(), 20));
        List<SimilarClaimResponse.Match> matches = repository.findByStatusIgnoreCase("RESOLVED").stream()
            .map(claim -> score(query, claim))
            .filter(match -> match.similarityPercent() >= 15)
            .sorted(Comparator.comparingDouble(SimilarClaimResponse.Match::similarityPercent).reversed())
            .limit(limit)
            .toList();
        return new SimilarClaimResponse("WEIGHTED_FIELD_AND_KEYWORD_V2", true,
            "Similarity is a heuristic ranking, not calibrated confidence or proof of equivalent coverage, liability, causation, or settlement. All demo records are synthetic.",
            matches);
    }

    private SimilarClaimResponse.Match score(SimilarClaimRequest query, Claim claim) {
        double total = 25;
        double earned = 0;
        List<String> matched = new ArrayList<>();
        List<String> differences = new ArrayList<>();

        if (same(query.lossType(), claim.getLossType())) {
            earned += 25;
            matched.add("Loss type");
        } else {
            differences.add("Different loss type");
        }

        if (provided(query.damageType())) {
            total += 15;
            if (same(query.damageType(), claim.getDamageType())) {
                earned += 15;
                matched.add("Damage type");
            } else {
                differences.add(claim.getDamageType() == null
                    ? "Historical damage type is not recorded"
                    : "Damage type differs");
            }
        }
        if (provided(query.vehicleMake())) {
            total += 10;
            if (same(query.vehicleMake(), claim.getVehicleMake())) {
                earned += 10;
                matched.add("Vehicle make");
            } else {
                differences.add(claim.getVehicleMake() == null
                    ? "Historical vehicle make is not recorded"
                    : "Vehicle make differs");
            }
        }
        if (provided(query.vehicleModel())) {
            total += 10;
            if (same(query.vehicleModel(), claim.getVehicleModel())) {
                earned += 10;
                matched.add("Vehicle model");
            } else {
                differences.add(claim.getVehicleModel() == null
                    ? "Historical vehicle model is not recorded"
                    : "Vehicle model differs");
            }
        }
        if (query.vehicleYear() != null) {
            total += 5;
            if (claim.getVehicleYear() == null) {
                differences.add("Historical vehicle year is not recorded");
            } else if (Math.abs(query.vehicleYear() - claim.getVehicleYear()) <= 2) {
                earned += 5;
                matched.add("Vehicle year (within two years)");
            } else {
                differences.add("Vehicle year differs by more than two years");
            }
        }
        if (provided(query.coverageType())) {
            total += 10;
            if (same(query.coverageType(), claim.getCoverageType())) {
                earned += 10;
                matched.add("Coverage type");
            } else {
                differences.add(claim.getCoverageType() == null
                    ? "Historical coverage type is not recorded"
                    : "Coverage type differs");
            }
        }
        if (provided(query.location())) {
            total += 5;
            if (same(query.location(), claim.getLocation())) {
                earned += 5;
                matched.add("Location");
            } else {
                differences.add(claim.getLocation() == null
                    ? "Historical location is not recorded"
                    : "Location differs");
            }
        }
        if (provided(query.liabilityStatus())) {
            total += 5;
            String queryStatus = normalizeLiability(query.liabilityStatus());
            String historicalStatus = normalizeLiability(claim.getLiabilityStatus());
            if (queryStatus != null && queryStatus.equals(historicalStatus)) {
                earned += 5;
                matched.add("Liability status");
            } else {
                differences.add(claim.getLiabilityStatus() == null
                    ? "Historical liability status is not recorded"
                    : "Liability status differs: historical " + claim.getLiabilityStatus()
                        + " vs current " + query.liabilityStatus());
            }
        }

        Set<String> queryWords = words(query.description());
        Set<String> claimWords = words(claim.getDescription() + " "
            + claim.getInvestigationNotes() + " " + claim.getDamageType());
        double overlap = queryWords.isEmpty() ? 0
            : queryWords.stream().filter(claimWords::contains).count() / (double) queryWords.size();
        total += 15;
        earned += 15 * overlap;
        if (overlap >= 0.25) {
            matched.add("Description and investigation keywords");
        } else {
            differences.add("Limited narrative keyword overlap");
        }

        return new SimilarClaimResponse.Match(
            ClaimResponse.from(claim),
            Math.round(earned / total * 1000.0) / 10.0,
            matched,
            differences,
            claim.getSourceReference()
        );
    }

    private boolean same(String left, String right) {
        return provided(left) && provided(right) && left.trim().equalsIgnoreCase(right.trim());
    }

    private boolean provided(String value) {
        return value != null && !value.isBlank();
    }

    private String normalizeLiability(String value) {
        if (!provided(value)) return null;
        String normalized = value.toLowerCase(Locale.ROOT);
        if (normalized.contains("not applicable")) return "not applicable";
        if (normalized.contains("disput") || normalized.contains("shared")) return "disputed";
        if (normalized.contains("accept") || normalized.contains("establish")) return "established";
        if (normalized.contains("investigat") || normalized.contains("review")) return "under investigation";
        return normalized;
    }

    private Set<String> words(String text) {
        if (text == null) return Set.of();
        return Arrays.stream(text.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9 ]", " ").split("\\s+"))
            .filter(word -> word.length() > 3)
            .filter(word -> !STOP_WORDS.contains(word))
            .collect(java.util.stream.Collectors.toSet());
    }
}
