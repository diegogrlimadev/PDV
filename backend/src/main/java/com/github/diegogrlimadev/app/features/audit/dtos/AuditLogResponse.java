package com.github.diegogrlimadev.app.features.audit.dtos;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import com.github.diegogrlimadev.app.features.audit.models.AuditAction;
import com.github.diegogrlimadev.app.features.audit.models.AuditLog;

public record AuditLogResponse(
        UUID id, UUID userId, AuditAction action, String entity, UUID entityId,
        Map<String, Object> data, Instant createdAt) {

    public static AuditLogResponse from(AuditLog log) {
        return new AuditLogResponse(log.getId(), log.getUserId(), log.getAction(), log.getEntity(),
                log.getEntityId(), log.getData(), log.getCreatedAt());
    }
}
