package com.example.claimshub.dto;

import com.example.claimshub.entity.Claim;
import java.math.BigDecimal;
import java.time.LocalDate;

public record ClaimResponse(Long id, String claimNumber, String lossType, String description, String location,
    LocalDate lossDate, String vehicleMake, String vehicleModel, Integer vehicleYear, String damageType,
    String liabilityStatus, String coverageType, String status, String outcome, BigDecimal settlementMin,
    BigDecimal settlementMax, Integer resolutionDays, String investigationNotes, String coverageRationale,
    String sourceReference, boolean synthetic) {
    public static ClaimResponse from(Claim c) {
        return new ClaimResponse(c.getId(), c.getClaimNumber(), c.getLossType(), c.getDescription(), c.getLocation(),
            c.getLossDate(), c.getVehicleMake(), c.getVehicleModel(), c.getVehicleYear(), c.getDamageType(),
            c.getLiabilityStatus(), c.getCoverageType(), c.getStatus(), c.getOutcome(), c.getSettlementMin(),
            c.getSettlementMax(), c.getResolutionDays(), c.getInvestigationNotes(), c.getCoverageRationale(),
            c.getSourceReference(), c.isSynthetic());
    }
}
