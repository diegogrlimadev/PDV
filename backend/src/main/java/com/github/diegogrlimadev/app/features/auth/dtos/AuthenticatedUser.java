package com.github.diegogrlimadev.app.features.auth.dtos;

import java.util.UUID;

import com.github.diegogrlimadev.app.features.users.models.Role;

/** Identidade extraída do access token. */
public record AuthenticatedUser(UUID id, Role role) {
}
