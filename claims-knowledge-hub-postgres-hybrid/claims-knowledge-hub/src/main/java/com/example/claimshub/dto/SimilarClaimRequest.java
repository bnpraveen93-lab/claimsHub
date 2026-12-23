package com.example.claimshub.dto;

import jakarta.validation.constraints.NotBlank;

public record SimilarClaimRequest(
    @NotBlank String lossType,
    @NotBlank String description,
    String location,
    String vehicleMake,
    String vehicleModel,
    Integer vehicleYear,
    String damageType,
    String liabilityStatus,
    String coverageType,
    Integer limit
) {}
