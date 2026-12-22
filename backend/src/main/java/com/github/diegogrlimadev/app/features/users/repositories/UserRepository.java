package com.github.diegogrlimadev.app.features.users.repositories;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.github.diegogrlimadev.app.features.users.models.User;

public interface UserRepository extends JpaRepository<User, UUID> {

    /** O e-mail deve vir normalizado (minúsculas), como é salvo pela entidade. */
    boolean existsByEmail(String email);

    Optional<User> findByEmail(String email);
}
