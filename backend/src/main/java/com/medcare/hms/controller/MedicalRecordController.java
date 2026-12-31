package com.medcare.hms.controller;

import com.medcare.hms.dto.MedicalRecordDtos;
import com.medcare.hms.security.CustomUserDetails;
import com.medcare.hms.service.MedicalRecordService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/records")
@RequiredArgsConstructor
public class MedicalRecordController {

    private final MedicalRecordService medicalRecordService;

    @PostMapping
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<MedicalRecordDtos.MedicalRecordResponse> create(
            @AuthenticationPrincipal CustomUserDetails user,
            @Valid @RequestBody MedicalRecordDtos.CreateMedicalRecordRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(medicalRecordService.createMedicalRecord(user, request));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('PATIENT','DOCTOR','ADMIN')")
    public List<MedicalRecordDtos.MedicalRecordResponse> list(
            @AuthenticationPrincipal CustomUserDetails user
    ) {
        return medicalRecordService.listRecords(user);
    }

    @GetMapping("/appointment/{appointmentId}")
    @PreAuthorize("hasAnyRole('PATIENT','DOCTOR','ADMIN')")
    public MedicalRecordDtos.MedicalRecordResponse getByAppointment(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long appointmentId
    ) {
        return medicalRecordService.getByAppointmentId(user, appointmentId);
    }
}
