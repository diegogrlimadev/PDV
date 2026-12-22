package com.github.diegogrlimadev.app.features.users.services;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;

import com.github.diegogrlimadev.app.features.users.services.impl.PasswordHasherImpl;

class PasswordHasherImplTest {

    private final PasswordHasher hasher =
            new PasswordHasherImpl(PasswordEncoderFactories.createDelegatingPasswordEncoder());

    @Test
    void hashesAndMatches() {
        String hash = hasher.hash("senha-segura");
        assertThat(hash).startsWith("{bcrypt}").doesNotContain("senha-segura");
        assertThat(hasher.matches("senha-segura", hash)).isTrue();
        assertThat(hasher.matches("outra-senha", hash)).isFalse();
    }

    @Test
    void rejectsBlankPasswordAndMissingHash() {
        assertThatIllegalArgumentException().isThrownBy(() -> hasher.hash("  "));
        assertThat(hasher.matches("senha-segura", null)).isFalse();
    }
}
