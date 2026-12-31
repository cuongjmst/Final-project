package com.medcare.hms.service;

import com.medcare.hms.entity.AuditLog;
import com.medcare.hms.repository.AuditLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuditLogService {

    private final AuditLogRepository auditLogRepository;

    public void log(String actorEmail, String action, String detailVi) {
        AuditLog entry = AuditLog.builder()
                .actorEmail(actorEmail != null ? actorEmail : "system@medcare.vn")
                .action(action)
                .detailVi(detailVi)
                .build();
        auditLogRepository.save(entry);
    }
}
