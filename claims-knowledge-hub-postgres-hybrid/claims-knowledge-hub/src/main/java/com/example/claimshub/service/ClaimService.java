package com.example.claimshub.service;

import com.example.claimshub.dto.*;
import com.example.claimshub.entity.Claim;
import com.example.claimshub.repository.ClaimRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
public class ClaimService {
    private final ClaimRepository repository;
    public ClaimService(ClaimRepository repository) { this.repository = repository; }
    @Transactional(readOnly = true) public List<ClaimResponse> list(String status, String lossType) {
        List<Claim> claims;
        if (status != null && lossType != null) claims = repository.findByStatusIgnoreCaseAndLossTypeIgnoreCase(status, lossType);
        else if (status != null) claims = repository.findByStatusIgnoreCase(status);
        else claims = repository.findAll();
        return claims.stream().map(ClaimResponse::from).toList();
    }
    @Transactional(readOnly = true) public ClaimResponse get(Long id) { return ClaimResponse.from(find(id)); }
    @Transactional public ClaimResponse create(ClaimRequest request) {
        if (repository.findByClaimNumber(request.claimNumber()).isPresent()) throw new IllegalArgumentException("Claim number already exists: " + request.claimNumber());
        Claim c = new Claim(); c.setClaimNumber(request.claimNumber()); c.setLossType(request.lossType()); c.setDescription(request.description());
        c.setLocation(request.location()); c.setLossDate(request.lossDate()); c.setVehicleMake(request.vehicleMake()); c.setVehicleModel(request.vehicleModel());
        c.setVehicleYear(request.vehicleYear()); c.setDamageType(request.damageType()); c.setLiabilityStatus(request.liabilityStatus()); c.setCoverageType(request.coverageType());
        c.setStatus("OPEN"); c.setSynthetic(true);
        return ClaimResponse.from(repository.save(c));
    }
    public Claim find(Long id) { return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Claim not found: " + id)); }
}
