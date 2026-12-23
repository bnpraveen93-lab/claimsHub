package com.example.claimshub.entity;

import jakarta.persistence.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "claim_evidence")
public class Evidence {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "claim_id") private Claim claim;
    @Column(name = "document_type", nullable = false, length = 80) private String documentType;
    @Column(nullable = false, length = 200) private String title;
    @Column(name = "source_reference", nullable = false, length = 200) private String sourceReference;
    @Column(length = 4000) private String excerpt;
    @Column(name = "recorded_at", nullable = false) private OffsetDateTime recordedAt = OffsetDateTime.now();
    protected Evidence() {}
    public Evidence(Claim claim, String documentType, String title, String sourceReference, String excerpt) {
        this.claim = claim; this.documentType = documentType; this.title = title; this.sourceReference = sourceReference; this.excerpt = excerpt;
    }
    public Long getId() { return id; }
    public Long getClaimId() { return claim.getId(); }
    public String getDocumentType() { return documentType; }
    public String getTitle() { return title; }
    public String getSourceReference() { return sourceReference; }
    public String getExcerpt() { return excerpt; }
    public OffsetDateTime getRecordedAt() { return recordedAt; }
}
