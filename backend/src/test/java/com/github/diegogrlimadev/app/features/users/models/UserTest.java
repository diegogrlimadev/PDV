package com.github.diegogrlimadev.app.features.users.models;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatIllegalArgumentException;

import java.math.BigDecimal;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

class UserTest {

    private static User user() {
        return new User("Maria Silva", "maria@loja.com", Role.OPERATOR);
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = { "   ", "ab", "  ab  " })
    void rejectsInvalidName(String name) {
        assertThatIllegalArgumentException().isThrownBy(() -> user().rename(name));
    }

    @Test
    void acceptsNameLengthLimits() {
        User user = user();
        user.rename("abc");
        user.rename("a".repeat(100));
        assertThatIllegalArgumentException().isThrownBy(() -> user.rename("a".repeat(101)));
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = { "   ", "a@", "sem-arroba", "a b@loja.com" })
    void rejectsInvalidEmail(String email) {
        assertThatIllegalArgumentException().isThrownBy(() -> user().changeEmail(email));
    }

    @Test
    void normalizesEmail() {
        User user = new User("Maria Silva", "  Maria@LOJA.com ", Role.OPERATOR);
        assertThat(user.getEmail()).isEqualTo("maria@loja.com");
    }

    @Test
    void deactivatesAndActivates() {
        User user = user();
        assertThat(user.isActive()).isTrue();
        user.deactivate();
        assertThat(user.isActive()).isFalse();
        user.activate();
        assertThat(user.isActive()).isTrue();
    }

    @Test
    void controlsCommission() {
        User user = user();
        user.enableCommission(new BigDecimal("2.50"));
        assertThat(user.isReceivesCommission()).isTrue();
        assertThatIllegalArgumentException()
                .isThrownBy(() -> user.enableCommission(new BigDecimal("100.01")));
        user.disableCommission();
        assertThat(user.getCommissionPercentage()).isZero();
    }
}
