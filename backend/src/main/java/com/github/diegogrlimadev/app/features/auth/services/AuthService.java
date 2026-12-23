package com.github.diegogrlimadev.app.features.auth.services;

import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.github.diegogrlimadev.app.features.audit.models.AuditAction;
import com.github.diegogrlimadev.app.features.audit.services.AuditService;
import com.github.diegogrlimadev.app.features.auth.dtos.AuthResult;
import com.github.diegogrlimadev.app.features.auth.dtos.UserResponse;
import com.github.diegogrlimadev.app.features.auth.exceptions.InvalidCredentialsException;
import com.github.diegogrlimadev.app.features.auth.models.RefreshToken;
import com.github.diegogrlimadev.app.features.auth.repositories.RefreshTokenRepository;
import com.github.diegogrlimadev.app.features.users.models.User;
import com.github.diegogrlimadev.app.features.users.repositories.UserRepository;
import com.github.diegogrlimadev.app.features.users.services.PasswordHasher;
import com.github.diegogrlimadev.app.shared.TokenHashes;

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
    private final AuditService auditService;
    // Conferido quando o e-mail não existe, para o tempo de resposta não revelar isso
    private final String dummyHash;

    public AuthService(
            UserRepository userRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordHasher passwordHasher,
            TokenService tokenService,
            AuditService auditService,
            @Value("${app.security.jwt.refresh-token-ttl}") Duration refreshTokenTtl) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordHasher = passwordHasher;
        this.tokenService = tokenService;
        this.auditService = auditService;
        this.refreshTokenTtl = refreshTokenTtl;
        this.dummyHash = passwordHasher.hash(UUID.randomUUID().toString());
    }

    // noRollbackFor: a falha precisa ficar registrada na auditoria
    @Transactional(noRollbackFor = InvalidCredentialsException.class)
    public AuthResult login(String email, String password) {
        String normalizedEmail = email.strip().toLowerCase(Locale.ROOT);
        User user = userRepository.findByEmail(normalizedEmail).orElse(null);
        String hash = user == null || user.getPasswordHash() == null ? dummyHash : user.getPasswordHash();
        boolean passwordMatches = passwordHasher.matches(password, hash);

        if (user == null || !user.isActive() || !passwordMatches) {
            log.warn("Falha de login");
            UUID userId = user == null ? null : user.getId();
            auditService.record(userId, AuditAction.LOGIN_FAILED, "users", userId, Map.of("email", normalizedEmail));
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
        RefreshToken token = refreshTokenRepository.findByTokenHash(TokenHashes.sha256(rawToken))
                .orElseThrow(() -> new InvalidCredentialsException(INVALID_SESSION));
        Instant now = Instant.now();

        if (token.isRevoked()) {
            log.warn("Refresh token reutilizado: sessões do usuário revogadas");
            UUID userId = token.getUser().getId();
            refreshTokenRepository.revokeAllByUserId(userId, now);
            auditService.record(userId, AuditAction.REFRESH_TOKEN_REUSED, "users", userId, Map.of());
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
            refreshTokenRepository.deleteByTokenHash(TokenHashes.sha256(rawToken));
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
        String refreshToken = TokenHashes.newToken();
        refreshTokenRepository.save(new RefreshToken(
                user, TokenHashes.sha256(refreshToken), Instant.now().plus(refreshTokenTtl)));
        return new AuthResult(tokenService.createAccessToken(user), refreshToken, UserResponse.from(user));
    }
}
