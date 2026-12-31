package com.medcare.hms.service;

import com.medcare.hms.dto.AdminDtos;
import com.medcare.hms.dto.AppointmentDtos;
import com.medcare.hms.dto.ClinicDtos;
import com.medcare.hms.entity.*;
import com.medcare.hms.exception.ApiException;
import com.medcare.hms.repository.*;
import com.medcare.hms.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AdminService {

    private static final String DEFAULT_SLOTS =
            "08:00,08:30,09:00,09:30,10:00,10:30,13:30,14:00,14:30,15:00,15:30,16:00";

    private final UserRepository userRepository;
    private final DoctorRepository doctorRepository;
    private final SpecialtyRepository specialtyRepository;
    private final AppointmentRepository appointmentRepository;
    private final MedicalRecordRepository medicalRecordRepository;
    private final AuditLogRepository auditLogRepository;
    private final AppointmentService appointmentService;
    private final ClinicCatalogService clinicCatalogService;
    private final AuditLogService auditLogService;
    private final PasswordEncoder passwordEncoder;

    public AdminDtos.AdminDashboardResponse getDashboard() {
        long totalPatients = userRepository.countByRole(Role.PATIENT);
        long totalDoctors = doctorRepository.count();
        List<Appointment> allAppointments = appointmentRepository.findAllByOrderByCreatedAtDesc();
        long totalMedicalRecords = medicalRecordRepository.count();

        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (AppointmentStatus st : AppointmentStatus.values()) {
            byStatus.put(st.name(), 0L);
        }

        long projectedRevenue = 0L;
        long completedRevenue = 0L;

        for (Appointment a : allAppointments) {
            byStatus.merge(a.getStatus().name(), 1L, Long::sum);
            if (a.getStatus() == AppointmentStatus.CONFIRMED || a.getStatus() == AppointmentStatus.COMPLETED) {
                projectedRevenue += a.getFeeVnd();
            }
            if (a.getStatus() == AppointmentStatus.COMPLETED) {
                completedRevenue += a.getFeeVnd();
            }
        }

        List<Specialty> specialties = specialtyRepository.findAllByOrderByIdAsc();
        List<AdminDtos.SpecialtyRevenueItem> revenueBySpecialty = specialties.stream()
                .map(s -> {
                    long count = allAppointments.stream()
                            .filter(a -> a.getSpecialty().getId().equals(s.getId()))
                            .count();
                    long completed = allAppointments.stream()
                            .filter(a -> a.getSpecialty().getId().equals(s.getId()) && a.getStatus() == AppointmentStatus.COMPLETED)
                            .count();
                    long rev = allAppointments.stream()
                            .filter(a -> a.getSpecialty().getId().equals(s.getId())
                                    && (a.getStatus() == AppointmentStatus.CONFIRMED || a.getStatus() == AppointmentStatus.COMPLETED))
                            .mapToLong(Appointment::getFeeVnd)
                            .sum();
                    return new AdminDtos.SpecialtyRevenueItem(s.getId(), s.getCode(), s.getNameVi(), count, completed, rev);
                })
                .toList();

        List<AppointmentDtos.AppointmentResponse> recentAppointments = allAppointments.stream()
                .limit(20)
                .map(appointmentService::toResponse)
                .toList();

        List<AdminDtos.AuditLogResponse> recentAuditLogs = auditLogRepository.findTop50ByOrderByCreatedAtDesc().stream()
                .map(this::toAuditResponse)
                .toList();

        return new AdminDtos.AdminDashboardResponse(
                totalPatients,
                totalDoctors,
                allAppointments.size(),
                totalMedicalRecords,
                byStatus,
                projectedRevenue,
                completedRevenue,
                revenueBySpecialty,
                recentAppointments,
                recentAuditLogs
        );
    }

    public List<ClinicDtos.AdminUserResponse> listUsers() {
        return userRepository.findAllByOrderByCreatedAtDesc().stream()
                .map(u -> new ClinicDtos.AdminUserResponse(
                        u.getId(),
                        u.getEmail(),
                        u.getFullName(),
                        u.getPhone(),
                        u.getGender(),
                        u.getRole(),
                        u.getActive(),
                        u.getCreatedAt()
                ))
                .toList();
    }

    @Transactional
    public ClinicDtos.AdminUserResponse toggleUserActive(CustomUserDetails admin, Long userId) {
        if (admin.getId().equals(userId)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Không thể tự khóa tài khoản quản trị đang đăng nhập.");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy người dùng."));

        boolean nextState = !Boolean.TRUE.equals(user.getActive());
        user.setActive(nextState);
        User saved = userRepository.save(user);

        auditLogService.log(admin.getEmail(), nextState ? "USER_ACTIVATED" : "USER_DEACTIVATED",
                (nextState ? "Mở khóa" : "Tạm khóa") + " tài khoản " + saved.getEmail());

        return new ClinicDtos.AdminUserResponse(
                saved.getId(),
                saved.getEmail(),
                saved.getFullName(),
                saved.getPhone(),
                saved.getGender(),
                saved.getRole(),
                saved.getActive(),
                saved.getCreatedAt()
        );
    }

    @Transactional
    public ClinicDtos.DoctorResponse createDoctor(CustomUserDetails admin, ClinicDtos.CreateDoctorRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ApiException(HttpStatus.CONFLICT, "Email bác sĩ này đã tồn tại trong hệ thống.");
        }

        Specialty specialty = specialtyRepository.findById(request.specialtyId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy chuyên khoa."));

        User user = User.builder()
                .email(normalizedEmail)
                .passwordHash(passwordEncoder.encode(request.password()))
                .fullName(request.fullName().trim())
                .phone(request.phone() != null ? request.phone().trim() : null)
                .role(Role.DOCTOR)
                .active(true)
                .build();
        User savedUser = userRepository.save(user);

        String slots = (request.availableSlotsCsv() != null && !request.availableSlotsCsv().isBlank())
                ? request.availableSlotsCsv().trim()
                : DEFAULT_SLOTS;

        Doctor doctor = Doctor.builder()
                .user(savedUser)
                .specialty(specialty)
                .degreeTitle(request.degreeTitle().trim())
                .experienceYears(request.experienceYears())
                .roomNumber(request.roomNumber().trim())
                .bioVi(request.bioVi().trim())
                .rating(new BigDecimal("4.90"))
                .availableSlotsCsv(slots)
                .build();
        Doctor savedDoctor = doctorRepository.save(doctor);

        auditLogService.log(admin.getEmail(), "DOCTOR_CREATED",
                "Thêm bác sĩ mới " + savedDoctor.getDegreeTitle() + " " + savedUser.getFullName()
                        + " — Chuyên khoa " + specialty.getNameVi());

        return clinicCatalogService.toDoctorResponse(savedDoctor);
    }

    public List<AdminDtos.AuditLogResponse> listAuditLogs() {
        return auditLogRepository.findTop50ByOrderByCreatedAtDesc().stream()
                .map(this::toAuditResponse)
                .toList();
    }

    private AdminDtos.AuditLogResponse toAuditResponse(AuditLog log) {
        return new AdminDtos.AuditLogResponse(
                log.getId(),
                log.getActorEmail(),
                log.getAction(),
                log.getDetailVi(),
                log.getCreatedAt()
        );
    }
}
