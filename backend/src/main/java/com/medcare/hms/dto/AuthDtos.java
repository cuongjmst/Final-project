package com.medcare.hms.dto;

import com.medcare.hms.entity.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public final class AuthDtos {

    private AuthDtos() {}

    public static final String STRONG_PASSWORD_REGEX =
            "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&#^()_+\\-=]).{8,100}$";

    public static final String STRONG_PASSWORD_MESSAGE =
            "Mật khẩu phải có tối thiểu 8 ký tự, gồm chữ hoa, chữ thường, chữ số và ký tự đặc biệt.";

    public record RegisterRequest(
            @NotBlank(message = "Email không được để trống.")
            @Email(message = "Email không đúng định dạng.")
            @Size(max = 180)
            String email,

            @NotBlank(message = "Mật khẩu không được để trống.")
            @Pattern(regexp = STRONG_PASSWORD_REGEX, message = STRONG_PASSWORD_MESSAGE)
            String password,

            @NotBlank(message = "Họ và tên không được để trống.")
            @Size(min = 2, max = 150, message = "Họ và tên phải từ 2 đến 150 ký tự.")
            String fullName,

            @Pattern(regexp = "^$|^[0-9+\\-\\s]{9,20}$", message = "Số điện thoại không hợp lệ.")
            String phone,

            LocalDate dateOfBirth,

            @Size(max = 20)
            String gender
    ) {}

    public record LoginRequest(
            @NotBlank(message = "Vui lòng nhập email.")
            @Email(message = "Email không đúng định dạng.")
            String email,

            @NotBlank(message = "Vui lòng nhập mật khẩu.")
            String password
    ) {}

    public record UserProfileResponse(
            Long id,
            String email,
            String fullName,
            String phone,
            LocalDate dateOfBirth,
            String gender,
            Role role,
            Boolean active,
            Long doctorId,
            String specialtyName,
            String roomNumber
    ) {}

    public record AuthResponse(
            String token,
            String tokenType,
            UserProfileResponse user
    ) {}
}
