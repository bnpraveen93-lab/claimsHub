package com.example.claimshub.service;

import org.springframework.http.HttpStatus;

public class ClaimsAiException extends RuntimeException {
    private final HttpStatus status;

    public ClaimsAiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() { return status; }
}
