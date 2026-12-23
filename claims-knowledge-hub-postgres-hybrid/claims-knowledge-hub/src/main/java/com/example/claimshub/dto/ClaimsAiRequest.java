package com.example.claimshub.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ClaimsAiRequest(
    @NotBlank @Size(max = 2000) String description,
    @NotBlank String accidentType,
    @NotBlank String policyType,
    @NotBlank String liabilityStatus,
    String location,
    String vehicleMake,
    String vehicleModel,
    Integer vehicleYear,
    @NotNull List<@Size(max = 80) String> damage,
    @NotNull List<@Size(max = 80) String> evidence
) {}
