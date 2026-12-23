package com.example.claimshub.controller;
import com.example.claimshub.dto.AskRequest;
import com.example.claimshub.dto.ClaimsAiRequest;
import com.example.claimshub.dto.ClaimsAiResponse;
import com.example.claimshub.service.AssistantService;
import com.example.claimshub.service.ClaimsAiService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
@RestController @RequestMapping("/api/ai")
public class AiAssistantController {
 private final AssistantService service;
 private final ClaimsAiService claimsAiService;
 public AiAssistantController(AssistantService service, ClaimsAiService claimsAiService) {
  this.service=service;
  this.claimsAiService=claimsAiService;
 }
 @PostMapping("/analyze")
 public ClaimsAiResponse analyze(@Valid @RequestBody ClaimsAiRequest request) {
  return claimsAiService.analyze(request);
 }
 @PostMapping("/ask") public Map<String,Object> ask(@Valid @RequestBody AskRequest request){return service.answer(request);}
}
