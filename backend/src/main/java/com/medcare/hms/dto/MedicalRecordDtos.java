package com.medcare.hms.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class MedicalRecordDtos {

    private MedicalRecordDtos() {}

    public record PrescriptionItem(
            @NotBlank(message = "Tên thuốc không được để trống.")
            String medicineName,

            @NotBlank(message = "Liều lượng không được để trống.")
            String dosage,

            @NotBlank(message = "Tần suất dùng thuốc không được để trống.")
            String frequency,

            @NotBlank(message = "Thời gian sử dụng không được để trống.")
            String duration,

            String instructions
    ) {}

    public record CreateMedicalRecordRequest(
            @NotNull(message = "Thiếu mã lịch hẹn.")
            Long appointmentId,

            @NotBlank(message = "Chẩn đoán không được để trống.")
            @Size(min = 3, max = 1000)
            String diagnosisVi,

            @Size(max = 2000)
            String clinicalNotesVi,

            @NotEmpty(message = "Đơn thuốc cần có ít nhất 1 mục thuốc hoặc chỉ định.")
            @Valid
            List<PrescriptionItem> prescriptions,

            LocalDate followUpDate
    ) {}

    public record MedicalRecordResponse(
            Long id,
            Long appointmentId,
            String bookingCode,
            LocalDate appointmentDate,
            String timeSlot,
            Long patientId,
            String patientName,
            String patientEmail,
            String patientPhone,
            LocalDate patientDob,
            String patientGender,
            Long doctorId,
            String doctorName,
            String doctorDegree,
            String specialtyName,
            String roomNumber,
            String diagnosisVi,
            String clinicalNotesVi,
            List<PrescriptionItem> prescriptions,
            LocalDate followUpDate,
            LocalDateTime createdAt
    ) {}
}
