package com.medcare.hms.service;

import com.medcare.hms.dto.AuthDtos;
import com.medcare.hms.entity.Doctor;
import com.medcare.hms.entity.Role;
import com.medcare.hms.entity.User;
import com.medcare.hms.exception.ApiException;
import com.medcare.hms.repository.DoctorRepository;
import com.medcare.hms.repository.UserRepository;
import com.medcare.hms.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final DoctorRepository doctorRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final AuditLogService auditLogService;

    @Transactional
    public AuthDtos.AuthResponse registerPatient(AuthDtos.RegisterRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ApiException(HttpStatus.CONFLICT, "Email này đã được đăng ký trong hệ thống.");
        }

        User user = User.builder()
                .email(normalizedEmail)
                .passwordHash(passwordEncoder.encode(request.password()))
                .fullName(request.fullName().trim())
                .phone(request.phone() != null && !request.phone().isBlank() ? request.phone().trim() : null)
                .dateOfBirth(request.dateOfBirth())
                .gender(request.gender() != null && !request.gender().isBlank() ? request.gender().trim().toUpperCase() : "KHAC")
                .role(Role.PATIENT)
                .active(true)
                .build();

        User saved = userRepository.save(user);
        auditLogService.log(saved.getEmail(), "PATIENT_REGISTERED",
                "Bệnh nhân mới đăng ký tài khoản: " + saved.getFullName());

        String token = jwtService.generateToken(saved);
        return new AuthDtos.AuthResponse(token, "Bearer", toProfile(saved));
    }

    public AuthDtos.AuthResponse login(AuthDtos.LoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, request.password())
        );

        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "Email hoặc mật khẩu không chính xác."));

        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Tài khoản của bạn đã bị tạm khóa.");
        }

        auditLogService.log(user.getEmail(), "USER_LOGIN",
                "Đăng nhập thành công với vai trò " + user.getRole().name());

        String token = jwtService.generateToken(user);
        return new AuthDtos.AuthResponse(token, "Bearer", toProfile(user));
    }

    public AuthDtos.UserProfileResponse getCurrentProfile(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Không tìm thấy hồ sơ người dùng."));
        return toProfile(user);
    }

    public AuthDtos.UserProfileResponse toProfile(User user) {
        Long doctorId = null;
        String specialtyName = null;
        String roomNumber = null;
        if (user.getRole() == Role.DOCTOR) {
            Optional<Doctor> docOpt = doctorRepository.findByUserId(user.getId());
            if (docOpt.isPresent()) {
                Doctor doc = docOpt.get();
                doctorId = doc.getId();
                specialtyName = doc.getSpecialty().getNameVi();
                roomNumber = doc.getRoomNumber();
            }
        }
        return new AuthDtos.UserProfileResponse(
                user.getId(),
                user.getEmail(),
                user.getFullName(),
                user.getPhone(),
                user.getDateOfBirth(),
                user.getGender(),
                user.getRole(),
                user.getActive(),
                doctorId,
                specialtyName,
                roomNumber
        );
    }
}
