package com.medcare.hms.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public final class AdminDtos {

    private AdminDtos() {}

    public record SpecialtyRevenueItem(
            Long specialtyId,
            String specialtyCode,
            String specialtyName,
            long appointmentCount,
            long completedCount,
            long revenueVnd
    ) {}

    public record AuditLogResponse(
            Long id,
            String actorEmail,
            String action,
            String detailVi,
            LocalDateTime createdAt
    ) {}

    public record AdminDashboardResponse(
            long totalPatients,
            long totalDoctors,
            long totalAppointments,
            long totalMedicalRecords,
            Map<String, Long> appointmentsByStatus,
            long projectedRevenueVnd,
            long completedRevenueVnd,
            List<SpecialtyRevenueItem> revenueBySpecialty,
            List<AppointmentDtos.AppointmentResponse> recentAppointments,
            List<AuditLogResponse> recentAuditLogs
    ) {}
}
