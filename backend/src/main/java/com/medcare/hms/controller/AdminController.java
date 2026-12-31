package com.medcare.hms.controller;

import com.medcare.hms.dto.AdminDtos;
import com.medcare.hms.dto.ClinicDtos;
import com.medcare.hms.security.CustomUserDetails;
import com.medcare.hms.service.AdminService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;

    @GetMapping("/dashboard")
    public AdminDtos.AdminDashboardResponse dashboard() {
        return adminService.getDashboard();
    }

    @GetMapping("/users")
    public List<ClinicDtos.AdminUserResponse> users() {
        return adminService.listUsers();
    }

    @PatchMapping("/users/{id}/toggle-active")
    public ClinicDtos.AdminUserResponse toggleActive(
            @AuthenticationPrincipal CustomUserDetails admin,
            @PathVariable Long id
    ) {
        return adminService.toggleUserActive(admin, id);
    }

    @PostMapping("/doctors")
    public ResponseEntity<ClinicDtos.DoctorResponse> createDoctor(
            @AuthenticationPrincipal CustomUserDetails admin,
            @Valid @RequestBody ClinicDtos.CreateDoctorRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(adminService.createDoctor(admin, request));
    }

    @GetMapping("/audit-logs")
    public List<AdminDtos.AuditLogResponse> auditLogs() {
        return adminService.listAuditLogs();
    }
}
