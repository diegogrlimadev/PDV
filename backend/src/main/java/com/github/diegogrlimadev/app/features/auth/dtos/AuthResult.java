package com.github.diegogrlimadev.app.features.auth.dtos;

/** Uso interno: os tokens vão para os cookies, nunca para o corpo da resposta. */
public record AuthResult(String accessToken, String refreshToken, UserResponse user) {
}
