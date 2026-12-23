package com.github.diegogrlimadev.app.features.users.services;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.github.diegogrlimadev.app.features.audit.models.AuditAction;
import com.github.diegogrlimadev.app.features.audit.services.AuditService;
import com.github.diegogrlimadev.app.features.auth.repositories.RefreshTokenRepository;
import com.github.diegogrlimadev.app.features.users.dtos.UserSummary;
import com.github.diegogrlimadev.app.features.users.exceptions.UserOperationException;
import com.github.diegogrlimadev.app.features.users.models.Role;
import com.github.diegogrlimadev.app.features.users.models.User;
import com.github.diegogrlimadev.app.features.users.repositories.UserRepository;

@Service
public class UserManagementService {

    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final AuditService auditService;

    public UserManagementService(
            UserRepository userRepository,
            RefreshTokenRepository refreshTokenRepository,
            AuditService auditService) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<UserSummary> list() {
        return userRepository.findAll(Sort.by("name")).stream().map(UserSummary::from).toList();
    }

    @Transactional
    public UserSummary changeRole(UUID userId, Role role, UUID adminId) {
        User user = findOther(userId, adminId);
        Role previous = user.getRole();
        if (previous != role) {
            user.changeRole(role);
            auditService.record(adminId, AuditAction.USER_ROLE_CHANGED, "users", userId,
                    Map.of("before", previous.name(), "after", role.name()));
        }
        return UserSummary.from(user);
    }

    @Transactional
    public UserSummary setActive(UUID userId, boolean active, UUID adminId) {
        User user = findOther(userId, adminId);
        if (user.isActive() != active) {
            AuditAction action;
            if (active) {
                user.activate();
                action = AuditAction.USER_ACTIVATED;
            } else {
                user.deactivate();
                refreshTokenRepository.deleteAllByUserId(userId);
                action = AuditAction.USER_DEACTIVATED;
            }
            auditService.record(adminId, action, "users", userId,
                    Map.of("before", !active, "after", active));
        }
        return UserSummary.from(user);
    }

    /** O administrador não altera o próprio acesso, para a loja não ficar sem nenhum. */
    private User findOther(UUID userId, UUID adminId) {
        if (userId.equals(adminId)) {
            throw new UserOperationException(HttpStatus.CONFLICT, "Você não pode alterar o próprio acesso");
        }
        return userRepository.findById(userId)
                .orElseThrow(() -> new UserOperationException(HttpStatus.NOT_FOUND, "Usuário não encontrado"));
    }
}
