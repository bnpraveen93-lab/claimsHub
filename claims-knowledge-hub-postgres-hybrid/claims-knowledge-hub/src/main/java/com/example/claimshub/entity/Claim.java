package com.example.claimshub.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;

@Entity
@Table(name = "claims", indexes = {
    @Index(name = "idx_claims_status", columnList = "status"),
    @Index(name = "idx_claims_loss_type", columnList = "loss_type")
})
public class Claim {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "claim_number", nullable = false, unique = true, length = 40)
    private String claimNumber;
    @Column(name = "loss_type", nullable = false, length = 60)
    private String lossType;
    @Column(nullable = false, length = 2000)
    private String description;
    @Column(length = 80) private String location;
    @Column(name = "loss_date") private LocalDate lossDate;
    @Column(name = "vehicle_make", length = 80) private String vehicleMake;
    @Column(name = "vehicle_model", length = 80) private String vehicleModel;
    @Column(name = "vehicle_year") private Integer vehicleYear;
    @Column(name = "damage_type", length = 120) private String damageType;
    @Column(name = "liability_status", length = 80) private String liabilityStatus;
    @Column(name = "coverage_type", length = 100) private String coverageType;
    @Column(nullable = false, length = 30) private String status;
    @Column(name = "outcome", length = 100) private String outcome;
    @Column(name = "settlement_min", precision = 12, scale = 2) private BigDecimal settlementMin;
    @Column(name = "settlement_max", precision = 12, scale = 2) private BigDecimal settlementMax;
    @Column(name = "resolution_days") private Integer resolutionDays;
    @Column(name = "investigation_notes", length = 4000) private String investigationNotes;
    @Column(name = "coverage_rationale", length = 3000) private String coverageRationale;
    @Column(name = "source_reference", length = 200) private String sourceReference;
    @Column(name = "synthetic", nullable = false) private boolean synthetic = true;
    @Column(name = "created_at", nullable = false) private OffsetDateTime createdAt = OffsetDateTime.now();

    public Long getId() { return id; }
    public String getClaimNumber() { return claimNumber; }
    public void setClaimNumber(String v) { claimNumber = v; }
    public String getLossType() { return lossType; }
    public void setLossType(String v) { lossType = v; }
    public String getDescription() { return description; }
    public void setDescription(String v) { description = v; }
    public String getLocation() { return location; }
    public void setLocation(String v) { location = v; }
    public LocalDate getLossDate() { return lossDate; }
    public void setLossDate(LocalDate v) { lossDate = v; }
    public String getVehicleMake() { return vehicleMake; }
    public void setVehicleMake(String v) { vehicleMake = v; }
    public String getVehicleModel() { return vehicleModel; }
    public void setVehicleModel(String v) { vehicleModel = v; }
    public Integer getVehicleYear() { return vehicleYear; }
    public void setVehicleYear(Integer v) { vehicleYear = v; }
    public String getDamageType() { return damageType; }
    public void setDamageType(String v) { damageType = v; }
    public String getLiabilityStatus() { return liabilityStatus; }
    public void setLiabilityStatus(String v) { liabilityStatus = v; }
    public String getCoverageType() { return coverageType; }
    public void setCoverageType(String v) { coverageType = v; }
    public String getStatus() { return status; }
    public void setStatus(String v) { status = v; }
    public String getOutcome() { return outcome; }
    public void setOutcome(String v) { outcome = v; }
    public BigDecimal getSettlementMin() { return settlementMin; }
    public void setSettlementMin(BigDecimal v) { settlementMin = v; }
    public BigDecimal getSettlementMax() { return settlementMax; }
    public void setSettlementMax(BigDecimal v) { settlementMax = v; }
    public Integer getResolutionDays() { return resolutionDays; }
    public void setResolutionDays(Integer v) { resolutionDays = v; }
    public String getInvestigationNotes() { return investigationNotes; }
    public void setInvestigationNotes(String v) { investigationNotes = v; }
    public String getCoverageRationale() { return coverageRationale; }
    public void setCoverageRationale(String v) { coverageRationale = v; }
    public String getSourceReference() { return sourceReference; }
    public void setSourceReference(String v) { sourceReference = v; }
    public boolean isSynthetic() { return synthetic; }
    public void setSynthetic(boolean v) { synthetic = v; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
}
