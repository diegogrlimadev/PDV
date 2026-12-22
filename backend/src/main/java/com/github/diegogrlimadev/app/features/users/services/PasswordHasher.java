package com.github.diegogrlimadev.app.features.users.services;

/** Gera e confere hashes de senha e de PIN, sem expor o algoritmo usado. */
public interface PasswordHasher {

    String hash(String rawPassword);

    boolean matches(String rawPassword, String passwordHash);
}
