package com.medcare.hms.controller;

import com.medcare.hms.dto.ClinicDtos;
import com.medcare.hms.service.ClinicCatalogService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/public")
@RequiredArgsConstructor
public class PublicClinicController {

    private final ClinicCatalogService clinicCatalogService;

    @GetMapping("/specialties")
    public List<ClinicDtos.SpecialtyResponse> specialties() {
        return clinicCatalogService.listSpecialties();
    }

    @GetMapping("/doctors")
    public List<ClinicDtos.DoctorResponse> doctors(
            @RequestParam(required = false) Long specialtyId,
            @RequestParam(required = false) String q
    ) {
        return clinicCatalogService.listDoctors(specialtyId, q);
    }

    @GetMapping("/doctors/{doctorId}")
    public ClinicDtos.DoctorResponse doctor(@PathVariable Long doctorId) {
        return clinicCatalogService.getDoctor(doctorId);
    }

    @GetMapping("/doctors/{doctorId}/slots")
    public ClinicDtos.DoctorSlotsResponse doctorSlots(
            @PathVariable Long doctorId,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return clinicCatalogService.getDoctorSlots(doctorId, date);
    }
}
