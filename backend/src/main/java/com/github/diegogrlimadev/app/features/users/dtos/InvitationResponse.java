package com.github.diegogrlimadev.app.features.users.dtos;

import java.time.Instant;

/**
 * Convite recém-criado, para o administrador entregar o link ao funcionário.
 * O token só existe neste link; no banco fica o hash.
 */
public record InvitationResponse(UserSummary user, String invitationUrl, Instant expiresAt) {
}
