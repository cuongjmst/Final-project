package com.medcare.hms.controller;

import com.medcare.hms.dto.AppointmentDtos;
import com.medcare.hms.entity.AppointmentStatus;
import com.medcare.hms.security.CustomUserDetails;
import com.medcare.hms.service.AppointmentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/appointments")
@RequiredArgsConstructor
public class AppointmentController {

    private final AppointmentService appointmentService;

    @PostMapping
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<AppointmentDtos.AppointmentResponse> create(
            @AuthenticationPrincipal CustomUserDetails user,
            @Valid @RequestBody AppointmentDtos.CreateAppointmentRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(appointmentService.createAppointment(user, request));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('PATIENT','DOCTOR','ADMIN')")
    public List<AppointmentDtos.AppointmentResponse> list(
            @AuthenticationPrincipal CustomUserDetails user,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @RequestParam(required = false) AppointmentStatus status
    ) {
        return appointmentService.listAppointments(user, date, status);
    }

    @PatchMapping("/{id}/cancel")
    @PreAuthorize("hasAnyRole('PATIENT','DOCTOR','ADMIN')")
    public AppointmentDtos.AppointmentResponse cancel(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id
    ) {
        return appointmentService.cancelAppointment(user, id);
    }

    @PatchMapping("/{id}/confirm")
    @PreAuthorize("hasAnyRole('DOCTOR','ADMIN')")
    public AppointmentDtos.AppointmentResponse confirm(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id
    ) {
        return appointmentService.confirmAppointment(user, id);
    }

    @PatchMapping("/{id}/complete")
    @PreAuthorize("hasAnyRole('DOCTOR','ADMIN')")
    public AppointmentDtos.AppointmentResponse complete(
            @AuthenticationPrincipal CustomUserDetails user,
            @PathVariable Long id
    ) {
        return appointmentService.completeAppointment(user, id);
    }
}
