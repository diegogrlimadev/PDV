package com.github.diegogrlimadev.app.features.auth.security;

import java.time.Duration;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Component;

@Component
public class AuthCookies {

    public static final String ACCESS_TOKEN = "access_token";
    public static final String REFRESH_TOKEN = "refresh_token";

    private static final String ACCESS_PATH = "/api";
    // O refresh token só é enviado aos endpoints de autenticação
    private static final String REFRESH_PATH = "/api/v1/auth";

    private final boolean secure;
    private final Duration accessTtl;
    private final Duration refreshTtl;

    public AuthCookies(
            @Value("${app.security.cookie.secure}") boolean secure,
            @Value("${app.security.jwt.access-token-ttl}") Duration accessTtl,
            @Value("${app.security.jwt.refresh-token-ttl}") Duration refreshTtl) {
        this.secure = secure;
        this.accessTtl = accessTtl;
        this.refreshTtl = refreshTtl;
    }

    public ResponseCookie access(String token) {
        return cookie(ACCESS_TOKEN, token, ACCESS_PATH, accessTtl);
    }

    public ResponseCookie refresh(String token) {
        return cookie(REFRESH_TOKEN, token, REFRESH_PATH, refreshTtl);
    }

    public ResponseCookie expiredAccess() {
        return cookie(ACCESS_TOKEN, "", ACCESS_PATH, Duration.ZERO);
    }

    public ResponseCookie expiredRefresh() {
        return cookie(REFRESH_TOKEN, "", REFRESH_PATH, Duration.ZERO);
    }

    private ResponseCookie cookie(String name, String value, String path, Duration maxAge) {
        return ResponseCookie.from(name, value)
                .httpOnly(true)
                .secure(secure)
                .sameSite("Strict")
                .path(path)
                .maxAge(maxAge)
                .build();
    }
}
