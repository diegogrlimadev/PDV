package com.github.diegogrlimadev.app.features.auth.services;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.github.diegogrlimadev.app.features.auth.dtos.AuthResult;
import com.github.diegogrlimadev.app.features.auth.dtos.UserResponse;
import com.github.diegogrlimadev.app.features.auth.exceptions.InvalidCredentialsException;
import com.github.diegogrlimadev.app.features.auth.models.RefreshToken;
import com.github.diegogrlimadev.app.features.auth.repositories.RefreshTokenRepository;
import com.github.diegogrlimadev.app.features.users.models.User;
import com.github.diegogrlimadev.app.features.users.repositories.UserRepository;
import com.github.diegogrlimadev.app.features.users.services.PasswordHasher;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);
    private static final String INVALID_LOGIN = "E-mail ou senha inválidos";
    private static final String INVALID_SESSION = "Sessão inválida ou expirada";

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordHasher passwordHasher;
    private final TokenService tokenService;
    private final Duration refreshTokenTtl;
    private final SecureRandom random = new SecureRandom();
    // Conferido quando o e-mail não existe, para o tempo de resposta não revelar isso
    private final String dummyHash;

    public AuthService(
            UserRepository userRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordHasher passwordHasher,
            TokenService tokenService,
            @Value("${app.security.jwt.refresh-token-ttl}") Duration refreshTokenTtl) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordHasher = passwordHasher;
        this.tokenService = tokenService;
        this.refreshTokenTtl = refreshTokenTtl;
        this.dummyHash = passwordHasher.hash(UUID.randomUUID().toString());
    }

    @Transactional
    public AuthResult login(String email, String password) {
        User user = userRepository.findByEmail(email.strip().toLowerCase(Locale.ROOT)).orElse(null);
        String hash = user == null || user.getPasswordHash() == null ? dummyHash : user.getPasswordHash();
        boolean passwordMatches = passwordHasher.matches(password, hash);

        if (user == null || !user.isActive() || !passwordMatches) {
            log.warn("Falha de login");
            throw new InvalidCredentialsException(INVALID_LOGIN);
        }
        return issueTokens(user);
    }

    /**
     * Troca o refresh token por um novo par. Reapresentar um token já trocado indica
     * possível roubo, e então todas as sessões do usuário são revogadas.
     */
    // noRollbackFor: a revogação precisa ser gravada mesmo com a exceção
    @Transactional(noRollbackFor = InvalidCredentialsException.class)
    public AuthResult refresh(String rawToken) {
        if (rawToken == null) {
            throw new InvalidCredentialsException(INVALID_SESSION);
        }
        RefreshToken token = refreshTokenRepository.findByTokenHash(sha256(rawToken))
                .orElseThrow(() -> new InvalidCredentialsException(INVALID_SESSION));
        Instant now = Instant.now();

        if (token.isRevoked()) {
            log.warn("Refresh token reutilizado: sessões do usuário revogadas");
            refreshTokenRepository.revokeAllByUserId(token.getUser().getId(), now);
            throw new InvalidCredentialsException(INVALID_SESSION);
        }
        if (token.isExpired(now) || !token.getUser().isActive()) {
            throw new InvalidCredentialsException(INVALID_SESSION);
        }
        token.revoke(now);
        return issueTokens(token.getUser());
    }

    @Transactional
    public void logout(String rawToken) {
        if (rawToken != null) {
            refreshTokenRepository.deleteByTokenHash(sha256(rawToken));
        }
    }

    @Transactional(readOnly = true)
    public UserResponse currentUser(UUID userId) {
        return userRepository.findById(userId)
                .filter(User::isActive)
                .map(UserResponse::from)
                .orElseThrow(() -> new InvalidCredentialsException(INVALID_SESSION));
    }

    private AuthResult issueTokens(User user) {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String refreshToken = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        refreshTokenRepository.save(
                new RefreshToken(user, sha256(refreshToken), Instant.now().plus(refreshTokenTtl)));
        return new AuthResult(tokenService.createAccessToken(user), refreshToken, UserResponse.from(user));
    }

    private static String sha256(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
