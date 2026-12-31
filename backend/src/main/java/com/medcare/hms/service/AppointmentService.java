package com.medcare.hms.service;

import com.medcare.hms.dto.AppointmentDtos;
import com.medcare.hms.entity.*;
import com.medcare.hms.exception.ApiException;
import com.medcare.hms.repository.AppointmentRepository;
import com.medcare.hms.repository.DoctorRepository;
import com.medcare.hms.repository.MedicalRecordRepository;
import com.medcare.hms.repository.UserRepository;
import com.medcare.hms.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AppointmentService {

    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final DateTimeFormatter DATE_FMT = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final AppointmentRepository appointmentRepository;
    private final DoctorRepository doctorRepository;
    private final UserRepository userRepository;
    private final MedicalRecordRepository medicalRecordRepository;
    private final AuditLogService auditLogService;

    @Transactional
    public AppointmentDtos.AppointmentResponse createAppointment(
            CustomUserDetails currentUser,
            AppointmentDtos.CreateAppointmentRequest request
    ) {
        if (request.appointmentDate().isBefore(LocalDate.now())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Ngày khám không được nằm trong quá khứ.");
        }

        User patient = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy thông tin bệnh nhân."));

        Doctor doctor = doctorRepository.findById(request.doctorId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy bác sĩ được chọn."));

        if (!Boolean.TRUE.equals(doctor.getUser().getActive())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Bác sĩ hiện tạm ngưng nhận lịch khám.");
        }

        String slot = request.timeSlot().trim();
        List<String> doctorSlots = ClinicCatalogService.parseSlots(doctor.getAvailableSlotsCsv());
        if (!doctorSlots.contains(slot)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Khung giờ " + slot + " không nằm trong lịch khám của bác sĩ.");
        }

        boolean occupied = appointmentRepository.existsByDoctorIdAndAppointmentDateAndTimeSlotAndStatusIn(
                doctor.getId(),
                request.appointmentDate(),
                slot,
                ClinicCatalogService.OCCUPIED_STATUSES
        );
        if (occupied) {
            throw new ApiException(HttpStatus.CONFLICT,
                    "Khung giờ " + slot + " ngày " + request.appointmentDate() + " đã có bệnh nhân đặt. Vui lòng chọn khung giờ khác.");
        }

        Appointment appointment = Appointment.builder()
                .bookingCode(generateBookingCode(request.appointmentDate()))
                .patient(patient)
                .doctor(doctor)
                .specialty(doctor.getSpecialty())
                .appointmentDate(request.appointmentDate())
                .timeSlot(slot)
                .symptomsVi(request.symptomsVi().trim())
                .status(AppointmentStatus.PENDING)
                .feeVnd(doctor.getSpecialty().getConsultationFee())
                .build();

        Appointment saved = appointmentRepository.save(appointment);
        auditLogService.log(patient.getEmail(), "APPOINTMENT_BOOKED",
                "Đặt lịch khám " + saved.getBookingCode() + " với " + doctor.getUser().getFullName()
                        + " (" + saved.getAppointmentDate() + " " + saved.getTimeSlot() + ")");

        return toResponse(saved);
    }

    public List<AppointmentDtos.AppointmentResponse> listAppointments(
            CustomUserDetails currentUser,
            LocalDate date,
            AppointmentStatus status
    ) {
        List<Appointment> appointments;
        if (currentUser.getRole() == Role.PATIENT) {
            appointments = appointmentRepository.findByPatientIdOrderByAppointmentDateDescTimeSlotDesc(currentUser.getId());
        } else if (currentUser.getRole() == Role.DOCTOR) {
            Doctor doctor = doctorRepository.findByUserId(currentUser.getId())
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ bác sĩ."));
            appointments = date != null
                    ? appointmentRepository.findByDoctorIdAndAppointmentDateOrderByTimeSlotAsc(doctor.getId(), date)
                    : appointmentRepository.findByDoctorIdOrderByAppointmentDateAscTimeSlotAsc(doctor.getId());
        } else {
            appointments = appointmentRepository.findAllByOrderByCreatedAtDesc();
        }

        return appointments.stream()
                .filter(a -> status == null || a.getStatus() == status)
                .filter(a -> date == null || currentUser.getRole() == Role.DOCTOR || a.getAppointmentDate().equals(date))
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public AppointmentDtos.AppointmentResponse cancelAppointment(CustomUserDetails currentUser, Long appointmentId) {
        Appointment appt = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy lịch hẹn."));

        verifyOwnershipOrAdmin(currentUser, appt, true);

        if (appt.getStatus() == AppointmentStatus.COMPLETED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Không thể hủy lịch hẹn đã hoàn thành khám.");
        }
        if (appt.getStatus() == AppointmentStatus.CANCELLED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Lịch hẹn này đã được hủy trước đó.");
        }

        appt.setStatus(AppointmentStatus.CANCELLED);
        Appointment saved = appointmentRepository.save(appt);
        auditLogService.log(currentUser.getEmail(), "APPOINTMENT_CANCELLED",
                "Hủy lịch hẹn " + saved.getBookingCode() + " (ngày " + saved.getAppointmentDate() + " " + saved.getTimeSlot() + ")");
        return toResponse(saved);
    }

    @Transactional
    public AppointmentDtos.AppointmentResponse confirmAppointment(CustomUserDetails currentUser, Long appointmentId) {
        Appointment appt = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy lịch hẹn."));

        verifyOwnershipOrAdmin(currentUser, appt, false);

        if (appt.getStatus() != AppointmentStatus.PENDING) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Chỉ có thể xác nhận lịch hẹn ở trạng thái Chờ xác nhận.");
        }

        appt.setStatus(AppointmentStatus.CONFIRMED);
        Appointment saved = appointmentRepository.save(appt);
        auditLogService.log(currentUser.getEmail(), "APPOINTMENT_CONFIRMED",
                "Xác nhận lịch hẹn " + saved.getBookingCode() + " cho bệnh nhân " + saved.getPatient().getFullName());
        return toResponse(saved);
    }

    @Transactional
    public AppointmentDtos.AppointmentResponse completeAppointment(CustomUserDetails currentUser, Long appointmentId) {
        Appointment appt = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy lịch hẹn."));

        verifyOwnershipOrAdmin(currentUser, appt, false);

        if (appt.getStatus() == AppointmentStatus.CANCELLED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Không thể hoàn thành lịch hẹn đã bị hủy.");
        }

        appt.setStatus(AppointmentStatus.COMPLETED);
        Appointment saved = appointmentRepository.save(appt);
        auditLogService.log(currentUser.getEmail(), "APPOINTMENT_COMPLETED",
                "Hoàn thành khám lịch hẹn " + saved.getBookingCode());
        return toResponse(saved);
    }

    private void verifyOwnershipOrAdmin(CustomUserDetails currentUser, Appointment appt, boolean allowPatientOwner) {
        if (currentUser.getRole() == Role.ADMIN) {
            return;
        }
        if (currentUser.getRole() == Role.PATIENT) {
            if (!allowPatientOwner || !appt.getPatient().getId().equals(currentUser.getId())) {
                throw new ApiException(HttpStatus.FORBIDDEN, "Bạn không có quyền thao tác trên lịch hẹn này.");
            }
            return;
        }
        if (currentUser.getRole() == Role.DOCTOR) {
            Doctor doc = doctorRepository.findByUserId(currentUser.getId())
                    .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "Không tìm thấy hồ sơ bác sĩ."));
            if (!appt.getDoctor().getId().equals(doc.getId())) {
                throw new ApiException(HttpStatus.FORBIDDEN, "Lịch hẹn này thuộc bác sĩ khác.");
            }
        }
    }

    public AppointmentDtos.AppointmentResponse toResponse(Appointment a) {
        boolean hasEmr = medicalRecordRepository.existsByAppointmentId(a.getId());
        return new AppointmentDtos.AppointmentResponse(
                a.getId(),
                a.getBookingCode(),
                a.getPatient().getId(),
                a.getPatient().getFullName(),
                a.getPatient().getEmail(),
                a.getPatient().getPhone(),
                a.getDoctor().getId(),
                a.getDoctor().getUser().getFullName(),
                a.getDoctor().getDegreeTitle(),
                a.getDoctor().getRoomNumber(),
                a.getSpecialty().getId(),
                a.getSpecialty().getNameVi(),
                a.getAppointmentDate(),
                a.getTimeSlot(),
                a.getSymptomsVi(),
                a.getStatus(),
                a.getFeeVnd(),
                hasEmr,
                a.getCreatedAt()
        );
    }

    private String generateBookingCode(LocalDate date) {
        StringBuilder suffix = new StringBuilder(4);
        for (int i = 0; i < 4; i++) {
            suffix.append(CODE_CHARS.charAt(RANDOM.nextInt(CODE_CHARS.length())));
        }
        return "MC-" + date.format(DATE_FMT) + "-" + suffix;
    }
}
