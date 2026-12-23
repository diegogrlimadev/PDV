package com.github.diegogrlimadev.app.features.users.dtos;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AcceptInvitationRequest(
        @NotBlank String token,
        @NotBlank @Size(min = 8, max = 72) String password,
        @Pattern(regexp = "\\d{4,6}") String pin) {
}
