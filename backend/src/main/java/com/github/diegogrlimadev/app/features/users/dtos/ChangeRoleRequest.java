package com.github.diegogrlimadev.app.features.users.dtos;

import com.github.diegogrlimadev.app.features.users.models.Role;
import jakarta.validation.constraints.NotNull;

public record ChangeRoleRequest(@NotNull Role role) {
}
