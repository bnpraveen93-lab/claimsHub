package com.example.claimshub.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record ClaimRequest(
    @NotBlank String claimNumber,
    @NotBlank String lossType,
    @NotBlank @Size(max=2000) String description,
    String location,
    LocalDate lossDate,
    String vehicleMake,
    String vehicleModel,
    Integer vehicleYear,
    String damageType,
    String liabilityStatus,
    String coverageType
) {}
