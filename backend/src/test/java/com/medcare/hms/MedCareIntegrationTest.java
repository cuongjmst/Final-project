package com.medcare.hms;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.medcare.hms.dto.AppointmentDtos;
import com.medcare.hms.dto.AuthDtos;
import com.medcare.hms.dto.ClinicDtos;
import com.medcare.hms.dto.MedicalRecordDtos;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class MedCareIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void fullClinicWorkflow_authBookingDoubleBookEmrAndAdminKpis() throws Exception {
        // 1. Public specialties & doctors + security headers check
        mockMvc.perform(get("/api/v1/public/specialties"))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("X-Frame-Options", "DENY"))
                .andExpect(jsonPath("$.length()").value(6));

        MvcResult doctorsRes = mockMvc.perform(get("/api/v1/public/doctors"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(6))
                .andReturn();

        JsonNode doctorsJson = objectMapper.readTree(doctorsRes.getResponse().getContentAsString());
        Long minhDoctorId = null;
        Long cardioSpecialtyId = null;
        for (JsonNode d : doctorsJson) {
            if ("bs.minh@medcare.vn".equals(d.get("email").asText())) {
                minhDoctorId = d.get("id").asLong();
                cardioSpecialtyId = d.get("specialtyId").asLong();
                break;
            }
        }
        assertThat(minhDoctorId).isNotNull();
        assertThat(cardioSpecialtyId).isNotNull();

        // 2. Weak password rejected
        AuthDtos.RegisterRequest weakReq = new AuthDtos.RegisterRequest(
                "weak@example.com", "123456", "Nguyen Weak", "0912345678", LocalDate.of(1995, 5, 10), "NAM"
        );
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(weakReq)))
                .andExpect(status().isBadRequest());

        // 3. Strong patient registration + /me + RBAC guard on /admin
        AuthDtos.RegisterRequest patientReq = new AuthDtos.RegisterRequest(
                "benhnhan.an@medcare.vn", "Patient@2026!", "Nguyễn Văn An", "0912345678", LocalDate.of(1994, 3, 15), "NAM"
        );
        MvcResult regRes = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(patientReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.role").value("PATIENT"))
                .andReturn();

        String patientToken = objectMapper.readTree(regRes.getResponse().getContentAsString()).get("token").asText();

        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + patientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value("benhnhan.an@medcare.vn"));

        mockMvc.perform(get("/api/v1/admin/dashboard").header("Authorization", "Bearer " + patientToken))
                .andExpect(status().isForbidden());

        // 4. Book appointment & verify real-time slot occupied + double-booking prevention (409)
        LocalDate visitDate = LocalDate.now().plusDays(2);
        AppointmentDtos.CreateAppointmentRequest bookReq = new AppointmentDtos.CreateAppointmentRequest(
                minhDoctorId, visitDate, "09:00", "Đau tức ngực nhẹ và hồi hộp khi vận động mạnh."
        );
        MvcResult bookRes = mockMvc.perform(post("/api/v1/appointments")
                        .header("Authorization", "Bearer " + patientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(bookReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.feeVnd").value(400000))
                .andReturn();

        Long appointmentId = objectMapper.readTree(bookRes.getResponse().getContentAsString()).get("id").asLong();

        // Check slot endpoint reflects 09:00 as booked
        mockMvc.perform(get("/api/v1/public/doctors/{id}/slots", minhDoctorId)
                        .param("date", visitDate.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bookedSlots[0]").value("09:00"));

        // Double booking same doctor/date/slot MUST fail with 409 Conflict
        mockMvc.perform(post("/api/v1/appointments")
                        .header("Authorization", "Bearer " + patientToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(bookReq)))
                .andExpect(status().isConflict());

        // 5. Doctor login, confirm appointment, write EMR & prescription
        MvcResult docLoginRes = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.LoginRequest("bs.minh@medcare.vn", "TestDoctor@2026!"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("DOCTOR"))
                .andReturn();
        String doctorToken = objectMapper.readTree(docLoginRes.getResponse().getContentAsString()).get("token").asText();

        mockMvc.perform(patch("/api/v1/appointments/{id}/confirm", appointmentId)
                        .header("Authorization", "Bearer " + doctorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMED"));

        MedicalRecordDtos.CreateMedicalRecordRequest emrReq = new MedicalRecordDtos.CreateMedicalRecordRequest(
                appointmentId,
                "Tăng huyết áp độ 1, nhịp xoang nhanh nhẹ",
                "Huyết áp 142/88 mmHg, nhịp tim 94 lần/phút. Hạn chế muối, tập thể dục nhẹ mỗi ngày.",
                List.of(
                        new MedicalRecordDtos.PrescriptionItem("Amlodipine 5mg", "1 viên", "1 lần/ngày (sáng)", "30 ngày", "Uống sau ăn sáng"),
                        new MedicalRecordDtos.PrescriptionItem("Magne B6", "1 viên", "2 lần/ngày", "14 ngày", "Uống sau ăn")
                ),
                visitDate.plusDays(14)
        );
        mockMvc.perform(post("/api/v1/records")
                        .header("Authorization", "Bearer " + doctorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(emrReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.diagnosisVi").value("Tăng huyết áp độ 1, nhịp xoang nhanh nhẹ"))
                .andExpect(jsonPath("$.prescriptions.length()").value(2));

        // 6. Patient retrieves EMR and verifies ownership isolation
        mockMvc.perform(get("/api/v1/records")
                        .header("Authorization", "Bearer " + patientToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].prescriptions[0].medicineName").value("Amlodipine 5mg"));

        // Register second patient and ensure they CANNOT read first patient's EMR
        MvcResult patient2Res = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.RegisterRequest(
                                "benhnhan.binh@medcare.vn", "Patient@2026!", "Trần Bình", "0988777666", LocalDate.of(1992, 7, 1), "NAM"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        String patient2Token = objectMapper.readTree(patient2Res.getResponse().getContentAsString()).get("token").asText();

        mockMvc.perform(get("/api/v1/records/appointment/{id}", appointmentId)
                        .header("Authorization", "Bearer " + patient2Token))
                .andExpect(status().isForbidden());

        // 7. Book & cancel releases slot
        AppointmentDtos.CreateAppointmentRequest cancelBookReq = new AppointmentDtos.CreateAppointmentRequest(
                minhDoctorId, visitDate, "10:00", "Kiểm tra sức khỏe tim mạch định kỳ."
        );
        MvcResult book2Res = mockMvc.perform(post("/api/v1/appointments")
                        .header("Authorization", "Bearer " + patient2Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(cancelBookReq)))
                .andExpect(status().isCreated())
                .andReturn();
        Long appt2Id = objectMapper.readTree(book2Res.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(patch("/api/v1/appointments/{id}/cancel", appt2Id)
                        .header("Authorization", "Bearer " + patient2Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        mockMvc.perform(get("/api/v1/public/doctors/{id}/slots", minhDoctorId)
                        .param("date", visitDate.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bookedSlots.length()").value(1));

        // 8. Admin login, dashboard KPIs, revenue, audit logs, and add doctor
        MvcResult adminLoginRes = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new AuthDtos.LoginRequest("admin@medcare.vn", "TestAdmin@2026!"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("ADMIN"))
                .andReturn();
        String adminToken = objectMapper.readTree(adminLoginRes.getResponse().getContentAsString()).get("token").asText();

        mockMvc.perform(get("/api/v1/admin/dashboard")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalPatients").value(2))
                .andExpect(jsonPath("$.totalDoctors").value(6))
                .andExpect(jsonPath("$.completedRevenueVnd").value(400000))
                .andExpect(jsonPath("$.appointmentsByStatus.COMPLETED").value(1))
                .andExpect(jsonPath("$.appointmentsByStatus.CANCELLED").value(1))
                .andExpect(jsonPath("$.recentAuditLogs").isNotEmpty());

        ClinicDtos.CreateDoctorRequest newDocReq = new ClinicDtos.CreateDoctorRequest(
                "bs.khoa@medcare.vn", "DoctorNew@2026!", "Hoàng Đăng Khoa", "0903555888",
                cardioSpecialtyId, "ThS.BS", 9, "P209",
                "Bác sĩ chuyên khoa tim mạch lâm sàng và hồi sức tim mạch.", null
        );
        mockMvc.perform(post("/api/v1/admin/doctors")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(newDocReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.roomNumber").value("P209"));
    }
}
