package com.example.claimshub.service;

import com.example.claimshub.dto.AskRequest;
import com.example.claimshub.repository.ClaimRepository;
import org.springframework.stereotype.Service;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class AssistantService {
    private final ClaimRepository claims; private final ClaimService claimService;
    public AssistantService(ClaimRepository claims, ClaimService claimService) { this.claims=claims; this.claimService=claimService; }
    public Map<String,Object> answer(AskRequest request) {
        var result = new LinkedHashMap<String,Object>();
        if (request.claimId()!=null) {
            var c = claimService.find(request.claimId()); result.put("claimNumber", c.getClaimNumber());
            result.put("historicalFacts", Map.of("investigationNotes", c.getInvestigationNotes()==null?"Not recorded":c.getInvestigationNotes(),
                "coverageRationale", c.getCoverageRationale()==null?"Not recorded":c.getCoverageRationale(),
                "outcome", c.getOutcome()==null?"Not recorded":c.getOutcome(), "source", c.getSourceReference()==null?"Not recorded":c.getSourceReference()));
        } else result.put("historicalClaimsAvailable", claims.findByStatusIgnoreCase("RESOLVED").size());
        result.put("answer", "This prototype currently retrieves structured historical claim facts only. Connect an approved LLM provider to generate grounded natural-language answers to: " + request.question());
        result.put("mode", "PROVIDER_NEUTRAL_PLACEHOLDER");
        result.put("disclaimer", "Historical outcomes are not a coverage or settlement decision for the current claim. Adjuster review is required.");
        return result;
    }
}
