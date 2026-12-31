package com.medcare.hms.dto;

import com.medcare.hms.entity.Role;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class ClinicDtos {

    private ClinicDtos() {}

    public record SpecialtyResponse(
            Long id,
            String code,
            String nameVi,
            String descriptionVi,
            Long consultationFee,
            Long doctorCount
    ) {}

    public record DoctorResponse(
            Long id,
            Long userId,
            String fullName,
            String email,
            String phone,
            Long specialtyId,
            String specialtyCode,
            String specialtyName,
            Long consultationFee,
            String degreeTitle,
            Integer experienceYears,
            String roomNumber,
            String bioVi,
            BigDecimal rating,
            List<String> availableSlots,
            Boolean active
    ) {}

    public record DoctorSlotsResponse(
            Long doctorId,
            String doctorName,
            LocalDate date,
            List<String> allSlots,
            List<String> bookedSlots,
            List<String> availableSlots
    ) {}

    public record CreateDoctorRequest(
            @NotBlank(message = "Email bác sĩ không được để trống.")
            @Email(message = "Email không hợp lệ.")
            String email,

            @NotBlank(message = "Mật khẩu không được để trống.")
            @Pattern(regexp = AuthDtos.STRONG_PASSWORD_REGEX, message = AuthDtos.STRONG_PASSWORD_MESSAGE)
            String password,

            @NotBlank(message = "Họ tên bác sĩ không được để trống.")
            @Size(min = 2, max = 150)
            String fullName,

            @Size(max = 30)
            String phone,

            @NotNull(message = "Vui lòng chọn chuyên khoa.")
            Long specialtyId,

            @NotBlank(message = "Học hàm/Học vị không được để trống.")
            @Size(max = 120)
            String degreeTitle,

            @NotNull(message = "Số năm kinh nghiệm không được để trống.")
            @Min(value = 1, message = "Số năm kinh nghiệm phải lớn hơn 0.")
            @Max(value = 60)
            Integer experienceYears,

            @NotBlank(message = "Số phòng khám không được để trống.")
            @Size(max = 40)
            String roomNumber,

            @NotBlank(message = "Tiểu sử chuyên môn không được để trống.")
            @Size(max = 1000)
            String bioVi,

            @Size(max = 500)
            String availableSlotsCsv
    ) {}

    public record AdminUserResponse(
            Long id,
            String email,
            String fullName,
            String phone,
            String gender,
            Role role,
            Boolean active,
            LocalDateTime createdAt
    ) {}
}
