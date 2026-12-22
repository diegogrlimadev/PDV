package com.github.diegogrlimadev.app.features.auth.services;

import java.util.Optional;

import com.github.diegogrlimadev.app.features.auth.dtos.AuthenticatedUser;
import com.github.diegogrlimadev.app.features.users.models.User;

/** Emite e valida o access token, sem expor a biblioteca usada. */
public interface TokenService {

    String createAccessToken(User user);

    /** Vazio se o token for inválido, adulterado ou expirado. */
    Optional<AuthenticatedUser> verifyAccessToken(String token);
}
