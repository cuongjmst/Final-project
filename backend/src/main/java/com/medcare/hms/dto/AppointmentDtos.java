package com.medcare.hms.dto;

import com.medcare.hms.entity.AppointmentStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalDateTime;

public final class AppointmentDtos {

    private AppointmentDtos() {}

    public record CreateAppointmentRequest(
            @NotNull(message = "Vui lòng chọn bác sĩ.")
            Long doctorId,

            @NotNull(message = "Vui lòng chọn ngày khám.")
            LocalDate appointmentDate,

            @NotBlank(message = "Vui lòng chọn khung giờ khám.")
            @Size(max = 20)
            String timeSlot,

            @NotBlank(message = "Vui lòng mô tả triệu chứng hoặc lý do khám.")
            @Size(min = 5, max = 1000, message = "Mô tả triệu chứng từ 5 đến 1000 ký tự.")
            String symptomsVi
    ) {}

    public record AppointmentResponse(
            Long id,
            String bookingCode,
            Long patientId,
            String patientName,
            String patientEmail,
            String patientPhone,
            Long doctorId,
            String doctorName,
            String doctorDegree,
            String roomNumber,
            Long specialtyId,
            String specialtyName,
            LocalDate appointmentDate,
            String timeSlot,
            String symptomsVi,
            AppointmentStatus status,
            Long feeVnd,
            boolean hasMedicalRecord,
            LocalDateTime createdAt
    ) {}
}
