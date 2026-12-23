package com.example.claimshub.service;

import com.example.claimshub.repository.ClaimRepository;
import org.springframework.stereotype.Service;
import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class DashboardService {
    private final ClaimRepository repository;
    public DashboardService(ClaimRepository repository) { this.repository = repository; }
    public Map<String,Object> metrics() {
        var all = repository.findAll(); var resolved = all.stream().filter(c -> "RESOLVED".equalsIgnoreCase(c.getStatus())).toList();
        double avgDays = resolved.stream().filter(c -> c.getResolutionDays()!=null).mapToInt(c -> c.getResolutionDays()).average().orElse(0);
        BigDecimal low = resolved.stream().map(c -> c.getSettlementMin()).filter(v -> v!=null).min(BigDecimal::compareTo).orElse(BigDecimal.ZERO);
        BigDecimal high = resolved.stream().map(c -> c.getSettlementMax()).filter(v -> v!=null).max(BigDecimal::compareTo).orElse(BigDecimal.ZERO);
        Map<String,Object> result = new LinkedHashMap<>(); result.put("totalClaims", all.size()); result.put("openClaims", all.size()-resolved.size());
        result.put("resolvedClaims", resolved.size()); result.put("averageResolutionDays", Math.round(avgDays*10.0)/10.0);
        result.put("historicalSettlementBand", Map.of("min",low,"max",high)); result.put("syntheticDataset", true); return result;
    }
}
