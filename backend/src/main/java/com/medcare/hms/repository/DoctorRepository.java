package com.medcare.hms.repository;

import com.medcare.hms.entity.Doctor;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface DoctorRepository extends JpaRepository<Doctor, Long> {
    Optional<Doctor> findByUserId(Long userId);
    Optional<Doctor> findByUserEmailIgnoreCase(String email);
    List<Doctor> findBySpecialtyIdOrderByRatingDesc(Long specialtyId);
    List<Doctor> findAllByOrderByRatingDescIdAsc();
    long countBySpecialtyId(Long specialtyId);
}
