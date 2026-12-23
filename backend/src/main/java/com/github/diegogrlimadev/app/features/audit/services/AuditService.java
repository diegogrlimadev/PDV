package com.github.diegogrlimadev.app.features.audit.services;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.github.diegogrlimadev.app.features.audit.dtos.AuditLogResponse;
import com.github.diegogrlimadev.app.features.audit.models.AuditAction;
import com.github.diegogrlimadev.app.features.audit.models.AuditLog;
import com.github.diegogrlimadev.app.features.audit.repositories.AuditLogRepository;

@Service
public class AuditService {

    private static final int MAX_PAGE_SIZE = 100;

    private final AuditLogRepository repository;

    public AuditService(AuditLogRepository repository) {
        this.repository = repository;
    }

    /** Entra na transação de quem chamou: a ação e o registro são gravados juntos. */
    @Transactional
    public void record(UUID actorId, AuditAction action, String entity, UUID entityId, Map<String, Object> data) {
        repository.save(new AuditLog(actorId, action, entity, entityId, data));
    }

    @Transactional(readOnly = true)
    public List<AuditLogResponse> latest(int page, int size) {
        PageRequest request = PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, MAX_PAGE_SIZE));
        return repository.findAllByOrderByCreatedAtDesc(request).stream()
                .map(AuditLogResponse::from)
                .toList();
    }
}
