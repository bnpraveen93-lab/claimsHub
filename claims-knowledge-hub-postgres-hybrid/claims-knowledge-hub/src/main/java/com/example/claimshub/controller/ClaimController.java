package com.example.claimshub.controller;

import com.example.claimshub.dto.*;
import com.example.claimshub.service.*;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController @RequestMapping("/api/claims")
public class ClaimController {
    private final ClaimService service; private final SimilarityService similarity; private final EvidenceService evidence;
    public ClaimController(ClaimService service, SimilarityService similarity, EvidenceService evidence) { this.service=service; this.similarity=similarity; this.evidence=evidence; }
    @GetMapping public List<ClaimResponse> list(@RequestParam(required=false) String status, @RequestParam(required=false) String lossType) { return service.list(status, lossType); }
    @GetMapping("/{id}") public ClaimResponse get(@PathVariable Long id) { return service.get(id); }
    @PostMapping public ClaimResponse create(@Valid @RequestBody ClaimRequest request) { return service.create(request); }
    @PostMapping("/similar") public SimilarClaimResponse similar(@Valid @RequestBody SimilarClaimRequest request) { return similarity.findSimilar(request); }
    @GetMapping("/{id}/evidence") public List<EvidenceResponse> evidence(@PathVariable Long id) { return evidence.getForClaim(id); }
}
