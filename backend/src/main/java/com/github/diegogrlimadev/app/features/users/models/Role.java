package com.github.diegogrlimadev.app.features.users.models;

import static com.github.diegogrlimadev.app.features.users.models.Permission.*;

import java.util.EnumSet;
import java.util.Set;

/**
 * Perfis de usuário e o que cada um pode fazer (seção 3 do README do PDV).
 * Uma ação fora das duas listas é negada ao perfil.
 */
public enum Role {

    OPERATOR(
            // Permitido
            EnumSet.of(
                    OPEN_AND_CLOSE_CASH_REGISTER,
                    SELL_AND_RECEIVE_PAYMENT,
                    REMOVE_ITEM_BEFORE_CHECKOUT,
                    DISCOUNT_WITHIN_LIMIT,
                    EXCHANGE_WITHIN_PERIOD),
            // Só com autorização
            EnumSet.of(
                    DISCOUNT_ABOVE_LIMIT,
                    EXCHANGE_AFTER_PERIOD)),

    MANAGER(
            EnumSet.complementOf(EnumSet.of(
                    CANCEL_COMPLETED_SALE,
                    MANAGE_USERS,
                    CONFIGURE_STORE)),
            EnumSet.of(CANCEL_COMPLETED_SALE)),

    ADMIN(
            EnumSet.allOf(Permission.class),
            EnumSet.noneOf(Permission.class));

    private final Set<Permission> allowed;
    private final Set<Permission> needsAuthorization;

    Role(Set<Permission> allowed, Set<Permission> needsAuthorization) {
        this.allowed = allowed;
        this.needsAuthorization = needsAuthorization;
    }

    public boolean can(Permission permission) {
        return allowed.contains(permission);
    }

    public boolean requiresAuthorization(Permission permission) {
        return needsAuthorization.contains(permission);
    }
}
