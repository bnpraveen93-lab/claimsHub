package com.example.claimshub.dto;

import jakarta.validation.constraints.NotBlank;

public record AskRequest(@NotBlank String question, Long claimId) {}
