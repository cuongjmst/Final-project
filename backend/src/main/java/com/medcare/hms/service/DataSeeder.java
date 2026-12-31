package com.medcare.hms.service;

import com.medcare.hms.entity.Doctor;
import com.medcare.hms.entity.Role;
import com.medcare.hms.entity.Specialty;
import com.medcare.hms.entity.User;
import com.medcare.hms.repository.DoctorRepository;
import com.medcare.hms.repository.SpecialtyRepository;
import com.medcare.hms.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j
public class DataSeeder implements ApplicationRunner {

    private static final String DEFAULT_SLOTS =
            "08:00,08:30,09:00,09:30,10:00,10:30,13:30,14:00,14:30,15:00,15:30,16:00";

    private final SpecialtyRepository specialtyRepository;
    private final UserRepository userRepository;
    private final DoctorRepository doctorRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditLogService auditLogService;

    @Value("${app.seed.enabled:true}")
    private boolean seedEnabled;

    @Value("${app.seed.admin-email:admin@medcare.vn}")
    private String adminEmail;

    @Value("${app.seed.admin-password:}")
    private String adminPassword;

    @Value("${app.seed.doctor-password:}")
    private String doctorPassword;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!seedEnabled) {
            return;
        }
        seedSpecialtiesIfMissing();
        seedAdminIfMissing();
        seedDoctorsIfMissing();
    }

    private void seedSpecialtiesIfMissing() {
        List<Specialty> defaults = List.of(
                Specialty.builder()
                        .code("NOI_TONG_QUAT")
                        .nameVi("Nội tổng quát")
                        .descriptionVi("Khám sức khỏe tổng quát, tầm soát bệnh lý nội khoa, tiểu đường, huyết áp và tư vấn dinh dưỡng.")
                        .consultationFee(250000L)
                        .build(),
                Specialty.builder()
                        .code("TIM_MACH")
                        .nameVi("Tim mạch")
                        .descriptionVi("Chẩn đoán và điều trị tăng huyết áp, rối loạn nhịp tim, bệnh mạch vành, suy tim và siêu âm tim.")
                        .consultationFee(400000L)
                        .build(),
                Specialty.builder()
                        .code("NHI_KHOA")
                        .nameVi("Nhi khoa")
                        .descriptionVi("Chăm sóc sức khỏe toàn diện cho trẻ sơ sinh và trẻ em, hô hấp nhi, tiêu hóa nhi và tư vấn tiêm chủng.")
                        .consultationFee(300000L)
                        .build(),
                Specialty.builder()
                        .code("DA_LIEU")
                        .nameVi("Da liễu")
                        .descriptionVi("Điều trị viêm da cơ địa, mụn trứng cá, nấm da, dị ứng da và chăm sóc phục hồi da chuyên sâu.")
                        .consultationFee(280000L)
                        .build(),
                Specialty.builder()
                        .code("TAI_MUI_HONG")
                        .nameVi("Tai Mũi Họng")
                        .descriptionVi("Nội soi tai mũi họng, điều trị viêm xoang, viêm amidan, viêm tai giữa và rối loạn thính lực.")
                        .consultationFee(260000L)
                        .build(),
                Specialty.builder()
                        .code("CO_XUONG_KHOP")
                        .nameVi("Cơ Xương Khớp")
                        .descriptionVi("Chẩn đoán thoái hóa khớp, thoát vị đĩa đệm, loãng xương, gút và phục hồi chức năng vận động.")
                        .consultationFee(350000L)
                        .build()
        );

        for (Specialty s : defaults) {
            if (specialtyRepository.findByCode(s.getCode()).isEmpty()) {
                specialtyRepository.save(s);
            }
        }
    }

    private void seedAdminIfMissing() {
        if (adminPassword == null || adminPassword.isBlank()) {
            log.warn("SEED_ADMIN_PASSWORD is empty; skipping bootstrap admin creation.");
            return;
        }
        String email = adminEmail.trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            return;
        }
        User admin = User.builder()
                .email(email)
                .passwordHash(passwordEncoder.encode(adminPassword))
                .fullName("Quản trị viên MedCare HMS")
                .phone("0901000001")
                .gender("NAM")
                .role(Role.ADMIN)
                .active(true)
                .build();
        userRepository.save(admin);
        auditLogService.log("system@medcare.vn", "SYSTEM_SEED", "Khởi tạo tài khoản quản trị hệ thống: " + email);
    }

    private void seedDoctorsIfMissing() {
        if (doctorPassword == null || doctorPassword.isBlank()) {
            log.warn("SEED_DOCTOR_PASSWORD is empty; skipping bootstrap doctor creation.");
            return;
        }

        record DoctorSeed(
                String email, String fullName, String phone, String gender, LocalDate dob,
                String specialtyCode, String degreeTitle, int experienceYears, String roomNumber,
                String bioVi, String rating
        ) {}

        List<DoctorSeed> seeds = List.of(
                new DoctorSeed(
                        "bs.minh@medcare.vn", "Nguyễn Quang Minh", "0902111201", "NAM", LocalDate.of(1978, 4, 15),
                        "TIM_MACH", "PGS.TS.BS", 18, "P201",
                        "Chuyên gia đầu ngành tim mạch can thiệp và điều trị tăng huyết áp kháng trị, từng công tác tại Viện Tim mạch Quốc gia.",
                        "4.95"
                ),
                new DoctorSeed(
                        "bs.lan@medcare.vn", "Trần Thị Hương Lan", "0902111202", "NU", LocalDate.of(1981, 8, 22),
                        "NOI_TONG_QUAT", "TS.BS", 15, "P102",
                        "Chuyên sâu tầm soát bệnh lý chuyển hóa, đái tháo đường type 2, rối loạn lipid máu và quản lý sức khỏe gia đình.",
                        "4.92"
                ),
                new DoctorSeed(
                        "bs.hung@medcare.vn", "Lê Mạnh Hùng", "0902111203", "NAM", LocalDate.of(1982, 11, 5),
                        "NHI_KHOA", "BSCKII", 14, "P105",
                        "Hơn 14 năm kinh nghiệm điều trị bệnh lý hô hấp, hen phế quản trẻ em, dinh dưỡng nhi và theo dõi phát triển toàn diện.",
                        "4.94"
                ),
                new DoctorSeed(
                        "bs.thao@medcare.vn", "Phạm Thu Thảo", "0902111204", "NU", LocalDate.of(1986, 2, 19),
                        "DA_LIEU", "ThS.BS", 11, "P204",
                        "Chuyên điều trị viêm da cơ địa, mụn trứng cá nặng, dị ứng thuốc và phục hồi hàng rào bảo vệ da theo phác đồ chuẩn y khoa.",
                        "4.89"
                ),
                new DoctorSeed(
                        "bs.tuan@medcare.vn", "Đỗ Anh Tuấn", "0902111205", "NAM", LocalDate.of(1980, 6, 30),
                        "TAI_MUI_HONG", "BSCKII", 16, "P208",
                        "Chuyên gia nội soi tai mũi họng ống mềm không đau, điều trị viêm xoang mạn tính, viêm tai giữa và ngưng thở khi ngủ.",
                        "4.91"
                ),
                new DoctorSeed(
                        "bs.hanh@medcare.vn", "Vũ Ngọc Hạnh", "0902111206", "NU", LocalDate.of(1983, 9, 12),
                        "CO_XUONG_KHOP", "TS.BS", 13, "P302",
                        "Chuyên sâu điều trị thoái hóa khớp gối, thoát vị đĩa đệm cột sống thắt lưng, loãng xương và viêm khớp dạng thấp.",
                        "4.93"
                )
        );

        String encodedDocPassword = passwordEncoder.encode(doctorPassword);
        int createdCount = 0;

        for (DoctorSeed seed : seeds) {
            if (userRepository.existsByEmailIgnoreCase(seed.email())) {
                continue;
            }
            Specialty specialty = specialtyRepository.findByCode(seed.specialtyCode())
                    .orElseThrow(() -> new IllegalStateException("Missing specialty: " + seed.specialtyCode()));

            User user = User.builder()
                    .email(seed.email())
                    .passwordHash(encodedDocPassword)
                    .fullName(seed.fullName())
                    .phone(seed.phone())
                    .dateOfBirth(seed.dob())
                    .gender(seed.gender())
                    .role(Role.DOCTOR)
                    .active(true)
                    .build();
            User savedUser = userRepository.save(user);

            Doctor doctor = Doctor.builder()
                    .user(savedUser)
                    .specialty(specialty)
                    .degreeTitle(seed.degreeTitle())
                    .experienceYears(seed.experienceYears())
                    .roomNumber(seed.roomNumber())
                    .bioVi(seed.bioVi())
                    .rating(new BigDecimal(seed.rating()))
                    .availableSlotsCsv(DEFAULT_SLOTS)
                    .build();
            doctorRepository.save(doctor);
            createdCount++;
        }

        if (createdCount > 0) {
            auditLogService.log("system@medcare.vn", "SYSTEM_SEED",
                    "Khởi tạo " + createdCount + " hồ sơ bác sĩ chuyên khoa tại MedCare HMS.");
        }
    }
}
