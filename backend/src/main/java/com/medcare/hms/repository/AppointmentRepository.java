package com.medcare.hms.repository;

import com.medcare.hms.entity.Appointment;
import com.medcare.hms.entity.AppointmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
    boolean existsByDoctorIdAndAppointmentDateAndTimeSlotAndStatusIn(
            Long doctorId,
            LocalDate appointmentDate,
            String timeSlot,
            Collection<AppointmentStatus> statuses
    );

    List<Appointment> findByDoctorIdAndAppointmentDateAndStatusIn(
            Long doctorId,
            LocalDate appointmentDate,
            Collection<AppointmentStatus> statuses
    );

    List<Appointment> findByPatientIdOrderByAppointmentDateDescTimeSlotDesc(Long patientId);

    List<Appointment> findByDoctorIdOrderByAppointmentDateAscTimeSlotAsc(Long doctorId);

    List<Appointment> findByDoctorIdAndAppointmentDateOrderByTimeSlotAsc(Long doctorId, LocalDate date);

    List<Appointment> findAllByOrderByCreatedAtDesc();

    long countByStatus(AppointmentStatus status);
}
