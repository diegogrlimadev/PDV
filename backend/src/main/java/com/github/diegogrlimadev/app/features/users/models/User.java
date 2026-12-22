package com.github.diegogrlimadev.app.features.users.models;

import java.math.BigDecimal;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Pattern;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "users")
public class User {

    private static final int MIN_TEXT_LENGTH = 3;
    private static final int MAX_TEXT_LENGTH = 100;
    private static final BigDecimal MAX_PERCENTAGE = new BigDecimal("100");
    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^@\\s]+@[^@\\s]+$");

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 100)
    private String name;

    // A unicidade é garantida pelo índice uk_users_email (migration V1)
    @Column(nullable = false)
    private String email;

    @Column(name = "password_hash")
    private String passwordHash;

    @Column(name = "pin_hash")
    private String pinHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role;

    @Column(name = "receives_commission", nullable = false)
    private boolean receivesCommission;

    @Column(name = "commission_percentage", nullable = false, precision = 5, scale = 2)
    private BigDecimal commissionPercentage = BigDecimal.ZERO;

    @Column(nullable = false)
    private boolean active = true;

    /** Exigido pelo JPA. */
    protected User() {
    }

    /** Todo usuário nasce ativo e sem comissão. */
    public User(String name, String email, Role role) {
        rename(name);
        changeEmail(email);
        changeRole(role);
    }

    public void rename(String name) {
        this.name = requireText(name, "Nome");
    }

    public void changeEmail(String email) {
        String normalized = requireText(email, "E-mail").toLowerCase(Locale.ROOT);
        if (!EMAIL_PATTERN.matcher(normalized).matches()) {
            throw new IllegalArgumentException("E-mail inválido");
        }
        this.email = normalized;
    }

    public void changeRole(Role role) {
        if (role == null) {
            throw new IllegalArgumentException("Perfil é obrigatório");
        }
        this.role = role;
    }

    /** Recebe o hash já calculado, nunca a senha em texto puro. */
    public void definePasswordHash(String passwordHash) {
        this.passwordHash = requireHash(passwordHash, "Hash da senha");
    }

    /** Recebe o hash já calculado, nunca o PIN em texto puro. */
    public void definePinHash(String pinHash) {
        this.pinHash = requireHash(pinHash, "Hash do PIN");
    }

    public void enableCommission(BigDecimal percentage) {
        if (percentage == null
                || percentage.signum() < 0
                || percentage.compareTo(MAX_PERCENTAGE) > 0
                || percentage.stripTrailingZeros().scale() > 2) {
            throw new IllegalArgumentException(
                    "Percentual de comissão deve estar entre 0 e 100, com até 2 casas decimais");
        }
        this.receivesCommission = true;
        this.commissionPercentage = percentage;
    }

    public void disableCommission() {
        this.receivesCommission = false;
        this.commissionPercentage = BigDecimal.ZERO;
    }

    public void activate() {
        this.active = true;
    }

    /** Usuários são desativados em vez de apagados, para preservar o histórico. */
    public void deactivate() {
        this.active = false;
    }

    private static String requireText(String value, String field) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(field + " é obrigatório");
        }
        String text = value.strip();
        if (text.length() < MIN_TEXT_LENGTH || text.length() > MAX_TEXT_LENGTH) {
            throw new IllegalArgumentException(
                    field + " deve ter entre " + MIN_TEXT_LENGTH + " e " + MAX_TEXT_LENGTH + " caracteres");
        }
        return text;
    }

    private static String requireHash(String value, String field) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException(field + " é obrigatório");
        }
        return value;
    }

    public UUID getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getEmail() {
        return email;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public String getPinHash() {
        return pinHash;
    }

    public Role getRole() {
        return role;
    }

    public boolean isReceivesCommission() {
        return receivesCommission;
    }

    public BigDecimal getCommissionPercentage() {
        return commissionPercentage;
    }

    public boolean isActive() {
        return active;
    }

    /** Entidades são iguais quando têm a mesma identidade. */
    @Override
    public boolean equals(Object other) {
        if (this == other) {
            return true;
        }
        return other instanceof User user && id != null && id.equals(user.getId());
    }

    @Override
    public int hashCode() {
        return User.class.hashCode();
    }
}
