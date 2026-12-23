package com.github.diegogrlimadev.app.features.users.dtos;

import java.math.BigDecimal;
import com.github.diegogrlimadev.app.features.users.models.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/** commissionPercentage nulo significa que o usuário não recebe comissão. */
public record InviteUserRequest(
        @NotBlank String name,
        @NotBlank String email,
        @NotNull Role role,
        BigDecimal commissionPercentage) {
}
