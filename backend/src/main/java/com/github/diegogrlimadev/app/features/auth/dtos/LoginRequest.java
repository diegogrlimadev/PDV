package com.github.diegogrlimadev.app.features.auth.dtos;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank @Size(max = 100) String email,
        @NotBlank @Size(max = 72) String password) {
}
