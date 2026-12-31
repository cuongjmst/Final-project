package com.medcare.hms.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.medcare.hms.dto.MedicalRecordDtos;
import com.medcare.hms.entity.*;
import com.medcare.hms.exception.ApiException;
import com.medcare.hms.repository.AppointmentRepository;
import com.medcare.hms.repository.DoctorRepository;
import com.medcare.hms.repository.MedicalRecordRepository;
import com.medcare.hms.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.List;

@Service
@RequiredArgsConstructor
public class MedicalRecordService {

    private final MedicalRecordRepository medicalRecordRepository;
    private final AppointmentRepository appointmentRepository;
    private final DoctorRepository doctorRepository;
    private final AuditLogService auditLogService;
    private final ObjectMapper objectMapper;

    @Transactional
    public MedicalRecordDtos.MedicalRecordResponse createMedicalRecord(
            CustomUserDetails currentUser,
            MedicalRecordDtos.CreateMedicalRecordRequest request
    ) {
        Doctor doctor = doctorRepository.findByUserId(currentUser.getId())
                .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "Tài khoản không gắn với hồ sơ bác sĩ."));

        Appointment appointment = appointmentRepository.findById(request.appointmentId())
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy lịch hẹn khám."));

        if (!appointment.getDoctor().getId().equals(doctor.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Bạn chỉ có thể lập bệnh án cho bệnh nhân do mình phụ trách.");
        }

        if (appointment.getStatus() == AppointmentStatus.CANCELLED) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Không thể lập bệnh án cho lịch hẹn đã bị hủy.");
        }

        if (medicalRecordRepository.existsByAppointmentId(appointment.getId())) {
            throw new ApiException(HttpStatus.CONFLICT, "Lịch hẹn này đã có hồ sơ bệnh án điện tử.");
        }

        String prescriptionJson;
        try {
            prescriptionJson = objectMapper.writeValueAsString(request.prescriptions());
        } catch (JsonProcessingException e) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Định dạng đơn thuốc không hợp lệ.");
        }

        MedicalRecord record = MedicalRecord.builder()
                .appointment(appointment)
                .patient(appointment.getPatient())
                .doctor(doctor)
                .diagnosisVi(request.diagnosisVi().trim())
                .clinicalNotesVi(request.clinicalNotesVi() != null ? request.clinicalNotesVi().trim() : null)
                .prescriptionJson(prescriptionJson)
                .followUpDate(request.followUpDate())
                .build();

        MedicalRecord saved = medicalRecordRepository.save(record);

        appointment.setStatus(AppointmentStatus.COMPLETED);
        appointmentRepository.save(appointment);

        auditLogService.log(currentUser.getEmail(), "EMR_CREATED",
                "Lập hồ sơ bệnh án & kê đơn thuốc cho lịch hẹn " + appointment.getBookingCode()
                        + " (Bệnh nhân: " + appointment.getPatient().getFullName() + ")");

        return toResponse(saved);
    }

    public List<MedicalRecordDtos.MedicalRecordResponse> listRecords(CustomUserDetails currentUser) {
        List<MedicalRecord> records;
        if (currentUser.getRole() == Role.PATIENT) {
            records = medicalRecordRepository.findByPatientIdOrderByCreatedAtDesc(currentUser.getId());
        } else if (currentUser.getRole() == Role.DOCTOR) {
            Doctor doc = doctorRepository.findByUserId(currentUser.getId())
                    .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ bác sĩ."));
            records = medicalRecordRepository.findByDoctorIdOrderByCreatedAtDesc(doc.getId());
        } else {
            records = medicalRecordRepository.findAllByOrderByCreatedAtDesc();
        }
        return records.stream().map(this::toResponse).toList();
    }

    public MedicalRecordDtos.MedicalRecordResponse getByAppointmentId(CustomUserDetails currentUser, Long appointmentId) {
        MedicalRecord record = medicalRecordRepository.findByAppointmentId(appointmentId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Chưa có hồ sơ bệnh án cho lịch hẹn này."));

        if (currentUser.getRole() == Role.PATIENT && !record.getPatient().getId().equals(currentUser.getId())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Bạn không có quyền xem hồ sơ bệnh án của người khác.");
        }
        if (currentUser.getRole() == Role.DOCTOR) {
            Doctor doc = doctorRepository.findByUserId(currentUser.getId())
                    .orElseThrow(() -> new ApiException(HttpStatus.FORBIDDEN, "Không tìm thấy hồ sơ bác sĩ."));
            if (!record.getDoctor().getId().equals(doc.getId())) {
                throw new ApiException(HttpStatus.FORBIDDEN, "Bạn không có quyền xem hồ sơ bệnh án của bác sĩ khác.");
            }
        }
        return toResponse(record);
    }

    private MedicalRecordDtos.MedicalRecordResponse toResponse(MedicalRecord r) {
        List<MedicalRecordDtos.PrescriptionItem> items;
        try {
            items = objectMapper.readValue(r.getPrescriptionJson(), new TypeReference<>() {});
        } catch (JsonProcessingException e) {
            items = Collections.emptyList();
        }

        Appointment a = r.getAppointment();
        User p = r.getPatient();
        Doctor d = r.getDoctor();

        return new MedicalRecordDtos.MedicalRecordResponse(
                r.getId(),
                a.getId(),
                a.getBookingCode(),
                a.getAppointmentDate(),
                a.getTimeSlot(),
                p.getId(),
                p.getFullName(),
                p.getEmail(),
                p.getPhone(),
                p.getDateOfBirth(),
                p.getGender(),
                d.getId(),
                d.getUser().getFullName(),
                d.getDegreeTitle(),
                d.getSpecialty().getNameVi(),
                d.getRoomNumber(),
                r.getDiagnosisVi(),
                r.getClinicalNotesVi(),
                items,
                r.getFollowUpDate(),
                r.getCreatedAt()
        );
    }
}
