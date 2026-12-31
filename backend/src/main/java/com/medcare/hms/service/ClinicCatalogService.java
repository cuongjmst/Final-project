package com.medcare.hms.service;

import com.medcare.hms.dto.ClinicDtos;
import com.medcare.hms.entity.Appointment;
import com.medcare.hms.entity.AppointmentStatus;
import com.medcare.hms.entity.Doctor;
import com.medcare.hms.entity.Specialty;
import com.medcare.hms.exception.ApiException;
import com.medcare.hms.repository.AppointmentRepository;
import com.medcare.hms.repository.DoctorRepository;
import com.medcare.hms.repository.SpecialtyRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ClinicCatalogService {

    public static final List<AppointmentStatus> OCCUPIED_STATUSES = List.of(
            AppointmentStatus.PENDING,
            AppointmentStatus.CONFIRMED,
            AppointmentStatus.COMPLETED
    );

    private final SpecialtyRepository specialtyRepository;
    private final DoctorRepository doctorRepository;
    private final AppointmentRepository appointmentRepository;

    public List<ClinicDtos.SpecialtyResponse> listSpecialties() {
        return specialtyRepository.findAllByOrderByIdAsc().stream()
                .map(s -> new ClinicDtos.SpecialtyResponse(
                        s.getId(),
                        s.getCode(),
                        s.getNameVi(),
                        s.getDescriptionVi(),
                        s.getConsultationFee(),
                        doctorRepository.countBySpecialtyId(s.getId())
                ))
                .toList();
    }

    public List<ClinicDtos.DoctorResponse> listDoctors(Long specialtyId, String query) {
        List<Doctor> doctors = specialtyId != null
                ? doctorRepository.findBySpecialtyIdOrderByRatingDesc(specialtyId)
                : doctorRepository.findAllByOrderByRatingDescIdAsc();

        String normalizedQ = query != null ? query.trim().toLowerCase(Locale.ROOT) : "";

        return doctors.stream()
                .filter(d -> Boolean.TRUE.equals(d.getUser().getActive()))
                .filter(d -> normalizedQ.isEmpty()
                        || d.getUser().getFullName().toLowerCase(Locale.ROOT).contains(normalizedQ)
                        || d.getDegreeTitle().toLowerCase(Locale.ROOT).contains(normalizedQ)
                        || d.getSpecialty().getNameVi().toLowerCase(Locale.ROOT).contains(normalizedQ)
                        || d.getBioVi().toLowerCase(Locale.ROOT).contains(normalizedQ)
                        || d.getRoomNumber().toLowerCase(Locale.ROOT).contains(normalizedQ))
                .map(this::toDoctorResponse)
                .toList();
    }

    public ClinicDtos.DoctorResponse getDoctor(Long doctorId) {
        Doctor doctor = doctorRepository.findById(doctorId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy bác sĩ."));
        return toDoctorResponse(doctor);
    }

    public ClinicDtos.DoctorSlotsResponse getDoctorSlots(Long doctorId, LocalDate date) {
        Doctor doctor = doctorRepository.findById(doctorId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy bác sĩ."));
        LocalDate targetDate = date != null ? date : LocalDate.now();

        List<String> allSlots = parseSlots(doctor.getAvailableSlotsCsv());
        Set<String> bookedSet = appointmentRepository
                .findByDoctorIdAndAppointmentDateAndStatusIn(doctorId, targetDate, OCCUPIED_STATUSES)
                .stream()
                .map(Appointment::getTimeSlot)
                .collect(Collectors.toSet());

        List<String> bookedSlots = allSlots.stream().filter(bookedSet::contains).toList();
        List<String> availableSlots = allSlots.stream().filter(slot -> !bookedSet.contains(slot)).toList();

        return new ClinicDtos.DoctorSlotsResponse(
                doctor.getId(),
                doctor.getDegreeTitle() + " " + doctor.getUser().getFullName(),
                targetDate,
                allSlots,
                bookedSlots,
                availableSlots
        );
    }

    public ClinicDtos.DoctorResponse toDoctorResponse(Doctor d) {
        Specialty s = d.getSpecialty();
        return new ClinicDtos.DoctorResponse(
                d.getId(),
                d.getUser().getId(),
                d.getUser().getFullName(),
                d.getUser().getEmail(),
                d.getUser().getPhone(),
                s.getId(),
                s.getCode(),
                s.getNameVi(),
                s.getConsultationFee(),
                d.getDegreeTitle(),
                d.getExperienceYears(),
                d.getRoomNumber(),
                d.getBioVi(),
                d.getRating(),
                parseSlots(d.getAvailableSlotsCsv()),
                d.getUser().getActive()
        );
    }

    public static List<String> parseSlots(String csv) {
        if (csv == null || csv.isBlank()) {
            return List.of();
        }
        return Arrays.stream(csv.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
    }
}
