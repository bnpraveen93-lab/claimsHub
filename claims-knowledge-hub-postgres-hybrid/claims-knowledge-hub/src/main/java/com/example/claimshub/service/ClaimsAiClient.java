package com.example.claimshub.service;

import java.util.List;

public interface ClaimsAiClient {
    List<double[]> embed(List<String> input);
    String generateJson(String systemPrompt, String userPrompt);
}
