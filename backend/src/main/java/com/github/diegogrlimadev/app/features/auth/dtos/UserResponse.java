package com.github.diegogrlimadev.app.features.auth.dtos;

import java.util.UUID;

import com.github.diegogrlimadev.app.features.users.models.Role;
import com.github.diegogrlimadev.app.features.users.models.User;

public record UserResponse(UUID id, String name, String email, Role role) {

    public static UserResponse from(User user) {
        return new UserResponse(user.getId(), user.getName(), user.getEmail(), user.getRole());
    }
}
