package com.example.claimshub.controller;
import com.example.claimshub.repository.ClaimRepository;
import org.springframework.web.bind.annotation.*;
import java.util.*;
@RestController @RequestMapping("/api/analytics")
public class AnalyticsController {
 private final ClaimRepository repository; public AnalyticsController(ClaimRepository repository){this.repository=repository;}
 @GetMapping("/outcomes") public Map<String,Object> outcomes(){var rows=repository.findByStatusIgnoreCase("RESOLVED");
  var byOutcome=new TreeMap<String,Long>(); rows.forEach(c->byOutcome.merge(c.getOutcome()==null?"UNKNOWN":c.getOutcome(),1L,Long::sum));
  return Map.of("resolvedClaims",rows.size(),"outcomes",byOutcome,"syntheticDataset",true);}
}
