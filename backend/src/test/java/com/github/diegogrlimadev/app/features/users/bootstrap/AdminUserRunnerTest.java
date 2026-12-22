package com.github.diegogrlimadev.app.features.users.bootstrap;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import com.github.diegogrlimadev.app.features.users.models.Role;
import com.github.diegogrlimadev.app.features.users.models.User;
import com.github.diegogrlimadev.app.features.users.repositories.UserRepository;
import com.github.diegogrlimadev.app.features.users.services.PasswordHasher;

class AdminUserRunnerTest {

    private final UserRepository repository = mock(UserRepository.class);
    private final PasswordHasher hasher = mock(PasswordHasher.class);

    private AdminUserRunner runner(String name) {
        return new AdminUserRunner(repository, hasher, name, "Admin@Loja.com", "senha-segura");
    }

    @Test
    void createsAdminWithHashedPassword() {
        when(hasher.hash("senha-segura")).thenReturn("hash");

        runner("Administrador").run();

        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(repository).save(saved.capture());
        assertThat(saved.getValue().getRole()).isEqualTo(Role.ADMIN);
        assertThat(saved.getValue().getEmail()).isEqualTo("admin@loja.com");
        assertThat(saved.getValue().getPasswordHash()).isEqualTo("hash");
    }

    @Test
    void doesNothingWhenEmailAlreadyExists() {
        when(repository.existsByEmail("admin@loja.com")).thenReturn(true);

        runner("Administrador").run();

        verify(repository, never()).save(any());
    }

    @Test
    void skipsWhenAVariableIsMissing() {
        runner("").run();

        verifyNoInteractions(repository, hasher);
    }
}
