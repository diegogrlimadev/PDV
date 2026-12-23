package com.github.diegogrlimadev.app.features.users.dtos;

import java.math.BigDecimal;
import java.util.UUID;
import com.github.diegogrlimadev.app.features.users.models.Role;
import com.github.diegogrlimadev.app.features.users.models.User;

public record UserSummary(
        UUID id, String name, String email, Role role, boolean active,
        boolean receivesCommission, BigDecimal commissionPercentage, boolean invitationPending) {

    public static UserSummary from(User user) {
        return new UserSummary(user.getId(), user.getName(), user.getEmail(), user.getRole(), user.isActive(),
                user.isReceivesCommission(), user.getCommissionPercentage(), user.getPasswordHash() == null);
    }
}
