package com.github.diegogrlimadev.app.features.auth.services.impl;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.auth0.jwt.JWT;
import com.auth0.jwt.JWTVerifier;
import com.auth0.jwt.algorithms.Algorithm;
import com.auth0.jwt.exceptions.JWTVerificationException;
import com.auth0.jwt.interfaces.DecodedJWT;
import com.github.diegogrlimadev.app.features.auth.dtos.AuthenticatedUser;
import com.github.diegogrlimadev.app.features.auth.services.TokenService;
import com.github.diegogrlimadev.app.features.users.models.Role;
import com.github.diegogrlimadev.app.features.users.models.User;

@Service
public class JwtTokenService implements TokenService {

    private static final String ISSUER = "pdv";
    private static final String ROLE_CLAIM = "role";
    private static final int MIN_SECRET_BYTES = 32;

    private final Algorithm algorithm;
    private final JWTVerifier verifier;
    private final Duration ttl;

    public JwtTokenService(
            @Value("${app.security.jwt.secret}") String secret,
            @Value("${app.security.jwt.access-token-ttl}") Duration ttl) {
        if (secret.getBytes(StandardCharsets.UTF_8).length < MIN_SECRET_BYTES) {
            throw new IllegalStateException("JWT_SECRET deve ter no mínimo 32 caracteres");
        }
        this.algorithm = Algorithm.HMAC256(secret);
        this.verifier = JWT.require(algorithm)
                .withIssuer(ISSUER)
                .withClaimPresence("sub")
                .withClaimPresence("exp")
                .withClaimPresence(ROLE_CLAIM)
                .build();
        this.ttl = ttl;
    }

    @Override
    public String createAccessToken(User user) {
        Instant now = Instant.now();
        return JWT.create()
                .withIssuer(ISSUER)
                .withSubject(user.getId().toString())
                .withClaim(ROLE_CLAIM, user.getRole().name())
                .withIssuedAt(now)
                .withExpiresAt(now.plus(ttl))
                .sign(algorithm);
    }

    @Override
    public Optional<AuthenticatedUser> verifyAccessToken(String token) {
        try {
            DecodedJWT jwt = verifier.verify(token);
            return Optional.of(new AuthenticatedUser(
                    UUID.fromString(jwt.getSubject()),
                    Role.valueOf(jwt.getClaim(ROLE_CLAIM).asString())));
        } catch (JWTVerificationException | IllegalArgumentException | NullPointerException e) {
            return Optional.empty();
        }
    }
}
