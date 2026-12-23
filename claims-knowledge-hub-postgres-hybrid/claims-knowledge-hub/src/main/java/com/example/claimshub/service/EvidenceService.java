package com.example.claimshub.service;

import com.example.claimshub.dto.EvidenceResponse;
import com.example.claimshub.repository.EvidenceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;

@Service
public class EvidenceService {
    private final EvidenceRepository repository; private final ClaimService claims;
    public EvidenceService(EvidenceRepository repository, ClaimService claims) { this.repository = repository; this.claims = claims; }
    @Transactional(readOnly = true)
    public List<EvidenceResponse> getForClaim(Long claimId) {
        claims.find(claimId);
        return repository.findByClaim_IdOrderByRecordedAtDesc(claimId).stream().map(EvidenceResponse::from).toList();
    }
}
