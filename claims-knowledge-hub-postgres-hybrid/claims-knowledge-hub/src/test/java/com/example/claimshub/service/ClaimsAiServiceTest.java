package com.example.claimshub.service;

import com.example.claimshub.config.ClaimsAiProperties;
import com.example.claimshub.dto.ClaimsAiRequest;
import com.example.claimshub.dto.ClaimsAiResponse;
import com.example.claimshub.entity.Claim;
import com.example.claimshub.entity.ClaimEmbedding;
import com.example.claimshub.entity.Evidence;
import com.example.claimshub.repository.ClaimEmbeddingRepository;
import com.example.claimshub.repository.ClaimRepository;
import com.example.claimshub.repository.EvidenceRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class ClaimsAiServiceTest {
    private final ClaimsAiProperties properties = new ClaimsAiProperties();
    private final ClaimsAiClient client = mock(ClaimsAiClient.class);
    private final ClaimRepository claims = mock(ClaimRepository.class);
    private final EvidenceRepository evidence = mock(EvidenceRepository.class);
    private final ClaimEmbeddingRepository embeddings = mock(ClaimEmbeddingRepository.class);

    @BeforeEach
    void enableAi() {
        properties.setEnabled(true);
        properties.setApiKey("test-key");
        properties.setEmbeddingModel("test-embedding-model");
        properties.setChatModel("test-chat-model");
    }

    @Test
    void returnsWithoutCallingAiWhenNoResolvedClaimsExist() {
        when(claims.findByStatusIgnoreCase("RESOLVED")).thenReturn(List.of());
        ClaimsAiService service = service();

        ClaimsAiResponse result = service.analyze(request());

        assertFalse(result.generated());
        assertTrue(result.retrievedClaims().isEmpty());
        assertTrue(result.uncertainty().contains("No model call was made"));
        verifyNoInteractions(client, evidence, embeddings);
    }

    @Test
    void reusesCachedHistoricalEmbeddingAndValidatesReturnedCitation() {
        Claim claim = mock(Claim.class);
        when(claim.getId()).thenReturn(7L);
        when(claim.getClaimNumber()).thenReturn("CLM-RESOLVED-7");
        when(claim.getStatus()).thenReturn("RESOLVED");
        when(claim.getLossType()).thenReturn("AUTO_COLLISION");
        when(claim.getDescription()).thenReturn("Rear impact with bumper damage.");
        Evidence source = mock(Evidence.class);
        when(source.getId()).thenReturn(55L);
        when(source.getClaimId()).thenReturn(7L);
        when(source.getDocumentType()).thenReturn("POLICE_REPORT");
        when(source.getTitle()).thenReturn("Police report");
        when(source.getSourceReference()).thenReturn("IR-7");
        when(source.getExcerpt()).thenReturn("Rear impact confirmed.");

        when(claims.findByStatusIgnoreCase("RESOLVED")).thenReturn(List.of(claim));
        when(evidence.findByClaim_IdInOrderByRecordedAtDesc(List.of(7L))).thenReturn(List.of(source));
        when(embeddings.findById(anyString())).thenReturn(Optional.empty());
        when(client.embed(org.mockito.ArgumentMatchers.anyList()))
            .thenReturn(List.of(new double[]{1, 0}, new double[]{1, 0}))
            .thenReturn(List.of(new double[]{1, 0}));
        when(client.generateJson(anyString(), anyString())).thenReturn("""
            {
              "summary":"Review the cited historical evidence.",
              "similarities":[{"text":"A rear impact is recorded.","evidenceIds":[55]}],
              "materialDifferences":[],
              "contradictions":[],
              "missingInformation":[],
              "recommendations":[],
              "uncertainty":"The historical sample is limited."
            }
            """);
        ClaimsAiService service = service();

        ClaimsAiResponse first = service.analyze(request());
        ArgumentCaptor<String> userPrompt = ArgumentCaptor.forClass(String.class);
        verify(client).generateJson(anyString(), userPrompt.capture());
        assertTrue(userPrompt.getValue().contains("\"allowedEvidenceIds\":[55]"));
        ArgumentCaptor<String> contentHash = ArgumentCaptor.forClass(String.class);
        verify(embeddings).findById(contentHash.capture());
        when(embeddings.findById(contentHash.getValue()))
            .thenReturn(Optional.of(new ClaimEmbedding(contentHash.getValue(),
                properties.getEmbeddingModel(), "[1.0,0.0]")));

        ClaimsAiResponse second = service.analyze(request());

        assertTrue(first.generated());
        assertEquals(55L, first.similarities().getFirst().citations().getFirst().evidenceId());
        assertEquals("IR-7", second.similarities().getFirst().citations().getFirst().sourceReference());
        verify(client).embed(argThat(inputs -> inputs.size() == 2));
        verify(client).embed(argThat(inputs -> inputs.size() == 1));
    }

    private ClaimsAiService service() {
        return new ClaimsAiService(properties, client, claims, evidence, embeddings, new ObjectMapper());
    }

    private ClaimsAiRequest request() {
        return new ClaimsAiRequest(
            "Rear impact with front bumper damage.",
            "Collision",
            "Comprehensive",
            "Under Investigation",
            "Chennai",
            "Toyota",
            "Camry",
            2022,
            List.of("Front bumper"),
            List.of("Police Report")
        );
    }
}
