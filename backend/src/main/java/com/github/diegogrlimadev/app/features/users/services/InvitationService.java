package com.github.diegogrlimadev.app.features.users.services;

import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.github.diegogrlimadev.app.features.audit.models.AuditAction;
import com.github.diegogrlimadev.app.features.audit.services.AuditService;
import com.github.diegogrlimadev.app.features.users.dtos.InvitationResponse;
import com.github.diegogrlimadev.app.features.users.dtos.InviteUserRequest;
import com.github.diegogrlimadev.app.features.users.dtos.UserSummary;
import com.github.diegogrlimadev.app.features.users.exceptions.UserOperationException;
import com.github.diegogrlimadev.app.features.users.models.User;
import com.github.diegogrlimadev.app.features.users.models.UserInvitation;
import com.github.diegogrlimadev.app.features.users.repositories.UserInvitationRepository;
import com.github.diegogrlimadev.app.features.users.repositories.UserRepository;
import com.github.diegogrlimadev.app.shared.TokenHashes;

@Service
public class InvitationService {

    private final UserRepository userRepository;
    private final UserInvitationRepository invitationRepository;
    private final PasswordHasher passwordHasher;
    private final AuditService auditService;
    private final Duration ttl;
    private final String frontendUrl;

    public InvitationService(
            UserRepository userRepository,
            UserInvitationRepository invitationRepository,
            PasswordHasher passwordHasher,
            AuditService auditService,
            @Value("${app.invitation.ttl}") Duration ttl,
            @Value("${app.invitation.frontend-url}") String frontendUrl) {
        this.userRepository = userRepository;
        this.invitationRepository = invitationRepository;
        this.passwordHasher = passwordHasher;
        this.auditService = auditService;
        this.ttl = ttl;
        this.frontendUrl = frontendUrl;
    }

    /** Único caminho para criar funcionários: a conta nasce sem senha. */
    @Transactional
    public InvitationResponse invite(InviteUserRequest request, UUID adminId) {
        User user = new User(request.name(), request.email(), request.role());
        if (request.commissionPercentage() != null) {
            user.enableCommission(request.commissionPercentage());
        }
        if (userRepository.existsByEmail(user.getEmail())) {
            throw new UserOperationException(HttpStatus.CONFLICT, "Já existe um usuário com este e-mail");
        }
        userRepository.save(user);
        auditService.record(adminId, AuditAction.USER_INVITED, "users", user.getId(),
                Map.of("email", user.getEmail(), "role", user.getRole().name()));
        return createInvitation(user, adminId);
    }

    @Transactional
    public InvitationResponse resend(UUID userId, UUID adminId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UserOperationException(HttpStatus.NOT_FOUND, "Usuário não encontrado"));
        if (user.getPasswordHash() != null || !user.isActive()) {
            throw new UserOperationException(HttpStatus.CONFLICT,
                    "Só é possível reenviar convite a usuário ativo que ainda não definiu a senha");
        }
        invitationRepository.deletePendingByUserId(userId);
        auditService.record(adminId, AuditAction.INVITATION_RESENT, "users", userId, Map.of());
        return createInvitation(user, adminId);
    }

    @Transactional
    public void accept(String token, String password, String pin) {
        Instant now = Instant.now();
        UserInvitation invitation = invitationRepository.findByTokenHash(TokenHashes.sha256(token))
                .filter(found -> found.isUsable(now))
                .orElseThrow(() -> new UserOperationException(HttpStatus.BAD_REQUEST, "Convite inválido ou expirado"));

        User user = invitation.getUser();
        user.definePasswordHash(passwordHasher.hash(password));
        if (pin != null) {
            user.definePinHash(passwordHasher.hash(pin));
        }
        invitation.accept(now);
        auditService.record(user.getId(), AuditAction.INVITATION_ACCEPTED, "users", user.getId(), Map.of());
    }

    private InvitationResponse createInvitation(User user, UUID adminId) {
        String token = TokenHashes.newToken();
        Instant expiresAt = Instant.now().plus(ttl);
        invitationRepository.save(new UserInvitation(user, adminId, TokenHashes.sha256(token), expiresAt));
        // O token vai no fragmento (#), que o navegador não envia a servidores nem logs
        return new InvitationResponse(UserSummary.from(user), frontendUrl + "/convite#token=" + token, expiresAt);
    }
}
