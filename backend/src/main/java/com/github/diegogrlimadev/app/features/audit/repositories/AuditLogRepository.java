package com.github.diegogrlimadev.app.features.audit.repositories;

import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.repository.Repository;
import com.github.diegogrlimadev.app.features.audit.models.AuditLog;

/** Estende só Repository: a auditoria não pode ser alterada nem apagada. */
public interface AuditLogRepository extends Repository<AuditLog, UUID> {

    AuditLog save(AuditLog log);

    List<AuditLog> findAllByOrderByCreatedAtDesc(Pageable pageable);
}
