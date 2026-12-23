package com.example.claimshub.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "claim_embeddings")
public class ClaimEmbedding {
    @Id
    @Column(name = "content_hash", nullable = false, length = 64)
    private String contentHash;

    @Column(name = "model_name", nullable = false, length = 160)
    private String modelName;

    @Column(name = "vector_json", nullable = false, columnDefinition = "TEXT")
    private String vectorJson;

    protected ClaimEmbedding() {}

    public ClaimEmbedding(String contentHash, String modelName, String vectorJson) {
        this.contentHash = contentHash;
        this.modelName = modelName;
        this.vectorJson = vectorJson;
    }

    public String getContentHash() { return contentHash; }
    public String getModelName() { return modelName; }
    public String getVectorJson() { return vectorJson; }
}
