package com.github.diegogrlimadev.app.features.users.bootstrap;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import com.github.diegogrlimadev.app.features.users.models.Role;
import com.github.diegogrlimadev.app.features.users.models.User;
import com.github.diegogrlimadev.app.features.users.repositories.UserRepository;
import com.github.diegogrlimadev.app.features.users.services.PasswordHasher;

/**
 * Cria o primeiro administrador a partir de ADMIN_NAME, ADMIN_EMAIL e ADMIN_PASSWORD.
 * Não altera um usuário que já exista com o mesmo e-mail.
 */
@Component
public class AdminUserRunner implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminUserRunner.class);

    private final UserRepository userRepository;
    private final PasswordHasher passwordHasher;
    private final String name;
    private final String email;
    private final String password;

    public AdminUserRunner(
            UserRepository userRepository,
            PasswordHasher passwordHasher,
            @Value("${ADMIN_NAME:}") String name,
            @Value("${ADMIN_EMAIL:}") String email,
            @Value("${ADMIN_PASSWORD:}") String password) {
        this.userRepository = userRepository;
        this.passwordHasher = passwordHasher;
        this.name = name;
        this.email = email;
        this.password = password;
    }

    @Override
    public void run(String... args) {
        if (name.isBlank() || email.isBlank() || password.isBlank()) {
            log.warn("Administrador não criado: defina ADMIN_NAME, ADMIN_EMAIL e ADMIN_PASSWORD");
            return;
        }

        User admin = new User(name, email, Role.ADMIN);
        if (userRepository.existsByEmail(admin.getEmail())) {
            log.info("Usuário com o e-mail de administrador já existe; nada foi alterado");
            return;
        }

        admin.definePasswordHash(passwordHasher.hash(password));
        userRepository.save(admin);
        log.info("Usuário administrador criado");
    }
}
