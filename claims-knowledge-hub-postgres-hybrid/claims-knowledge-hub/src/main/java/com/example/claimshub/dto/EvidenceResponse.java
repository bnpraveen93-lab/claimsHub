package com.example.claimshub.dto;

import com.example.claimshub.entity.Evidence;
import java.time.OffsetDateTime;

public record EvidenceResponse(Long id, Long claimId, String documentType, String title, String sourceReference, String excerpt, OffsetDateTime recordedAt) {
    public static EvidenceResponse from(Evidence e) {
        return new EvidenceResponse(e.getId(), e.getClaimId(), e.getDocumentType(), e.getTitle(), e.getSourceReference(), e.getExcerpt(), e.getRecordedAt());
    }
}
