package com.example.claimshub.service;

import com.example.claimshub.config.ClaimsAiProperties;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.http.client.SimpleClientHttpRequestFactory;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
public class EnterpriseLlmClient implements ClaimsAiClient {
    private final ClaimsAiProperties properties;
    private final RestClient restClient;

    public EnterpriseLlmClient(ClaimsAiProperties properties) {
        this.properties = properties;
        SimpleClientHttpRequestFactory requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(properties.getConnectTimeout());
        requestFactory.setReadTimeout(properties.getReadTimeout());

        RestClient.Builder builder = RestClient.builder()
            .baseUrl(properties.getBaseUrl())
            .requestFactory(requestFactory);
        String apiKey = properties.getApiKey() == null ? "" : properties.getApiKey().trim();
        if (!apiKey.isEmpty()) {
            String headerValue = apiKey.matches("(?i)^Bearer\\s+.*") ? apiKey : "Bearer " + apiKey;
            builder.defaultHeader("x-litellm-api-key", headerValue);
        }
        this.restClient = builder.build();
    }

    @Override
    public List<double[]> embed(List<String> input) {
        JsonNode response = post("/v1/embeddings", Map.of(
            "model", properties.getEmbeddingModel(),
            "input", input
        ));
        JsonNode data = response.path("data");
        if (!data.isArray() || data.size() != input.size()) {
            throw invalidResponse();
        }

        Map<Integer, double[]> indexed = new HashMap<>();
        for (int position = 0; position < data.size(); position++) {
            JsonNode item = data.get(position);
            int index = item.path("index").isInt() ? item.path("index").intValue() : position;
            JsonNode values = item.path("embedding");
            if (!values.isArray() || values.isEmpty()) {
                throw invalidResponse();
            }
            double[] vector = new double[values.size()];
            for (int i = 0; i < values.size(); i++) {
                JsonNode value = values.get(i);
                if (!value.isNumber() || !Double.isFinite(value.doubleValue())) {
                    throw invalidResponse();
                }
                vector[i] = value.doubleValue();
            }
            if (indexed.put(index, vector) != null) {
                throw invalidResponse();
            }
        }
        List<double[]> vectors = indexed.entrySet().stream()
            .sorted(Map.Entry.comparingByKey())
            .map(Map.Entry::getValue)
            .toList();
        if (vectors.size() != input.size()) {
            throw invalidResponse();
        }
        int dimensions = vectors.get(0).length;
        if (vectors.stream().anyMatch(vector -> vector.length != dimensions)) {
            throw invalidResponse();
        }
        return vectors;
    }

    @Override
    public String generateJson(String systemPrompt, String userPrompt) {
        JsonNode response = post("/v1/chat/completions", Map.of(
            "model", properties.getChatModel(),
            "messages", List.of(
                Map.of("role", "system", "content", systemPrompt),
                Map.of("role", "user", "content", userPrompt)
            ),
            "response_format", Map.of("type", "json_object"),
            "temperature", 0,
            "max_tokens", properties.getMaxOutputTokens()
        ));
        JsonNode content = response.path("choices").path(0).path("message").path("content");
        if (!content.isTextual() || content.asText().isBlank()) {
            throw invalidResponse();
        }
        return content.asText();
    }

    private JsonNode post(String path, Object body) {
        try {
            JsonNode response = restClient.post()
                .uri(path)
                .contentType(MediaType.APPLICATION_JSON)
                .accept(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(JsonNode.class);
            if (response == null) {
                throw invalidResponse();
            }
            return response;
        } catch (RestClientResponseException ex) {
            throw mapProviderError(ex.getStatusCode().value());
        } catch (ResourceAccessException ex) {
            throw new ClaimsAiException(HttpStatus.GATEWAY_TIMEOUT,
                "The enterprise AI service timed out or could not be reached.");
        } catch (RestClientException ex) {
            throw new ClaimsAiException(HttpStatus.BAD_GATEWAY,
                "The enterprise AI service returned an invalid response.");
        }
    }

    private ClaimsAiException mapProviderError(int status) {
        if (status == 401 || status == 403) {
            return new ClaimsAiException(HttpStatus.SERVICE_UNAVAILABLE,
                "Enterprise AI authentication or access failed. Check the backend configuration.");
        }
        if (status == 408) {
            return new ClaimsAiException(HttpStatus.GATEWAY_TIMEOUT,
                "The enterprise AI service timed out.");
        }
        if (status == 429) {
            return new ClaimsAiException(HttpStatus.TOO_MANY_REQUESTS,
                "The enterprise AI service is rate limited. Try again later.");
        }
        return new ClaimsAiException(HttpStatus.BAD_GATEWAY,
            "The enterprise AI service could not complete the request (HTTP " + status + ").");
    }

    private ClaimsAiException invalidResponse() {
        return new ClaimsAiException(HttpStatus.BAD_GATEWAY,
            "The enterprise AI service returned an unexpected response.");
    }

}
