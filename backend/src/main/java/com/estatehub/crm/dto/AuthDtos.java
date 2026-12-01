package com.estatehub.crm.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record LoginRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Enter a valid email address")
            String email,

            @NotBlank(message = "Password is required")
            String password
    ) {
    }

    public record LoginResponse(
            String token,
            String tokenType,
            long expiresIn,
            UserProfile user
    ) {
    }

    public record UserProfile(
            Long id,
            String fullName,
            String email,
            String phone,
            String avatar,
            String role,
            String status,
            String employeeCode,
            LocalDateTime lastLoginAt
    ) {
    }

    public record RegisterRequest(
            @NotBlank(message = "Full name is required")
            @Size(min = 2, max = 120, message = "Full name must be 2-120 characters")
            String fullName,

            @NotBlank(message = "Email is required")
            @Email(message = "Enter a valid email address")
            String email,

            @NotBlank(message = "Password is required")
            @Size(min = 8, max = 64, message = "Password must be at least 8 characters")
            String password,

            @Pattern(regexp = "^[+0-9()\\-\\s]{7,20}$", message = "Enter a valid phone number")
            String phone,

            String designation,
            String department
    ) {
    }

    public record ForgotPasswordRequest(
            @NotBlank(message = "Email is required")
            @Email(message = "Enter a valid email address")
            String email
    ) {
    }

    public record ForgotPasswordResponse(String message, String resetToken, LocalDateTime expiresAt) {
    }

    public record ResetPasswordRequest(
            @NotBlank(message = "Reset token is required") String token,
            @NotBlank(message = "New password is required")
            @Size(min = 8, max = 64, message = "Password must be at least 8 characters")
            String newPassword
    ) {
    }

    public record ChangePasswordRequest(
            @NotBlank(message = "Current password is required") String currentPassword,
            @NotBlank(message = "New password is required")
            @Size(min = 8, max = 64, message = "New password must be at least 8 characters")
            String newPassword
    ) {
    }

    public record UpdateProfileRequest(
            @NotBlank(message = "Full name is required")
            @Size(min = 2, max = 120) String fullName,
            @Pattern(regexp = "^[+0-9()\\-\\s]{7,20}$", message = "Enter a valid phone number") String phone,
            String avatar
    ) {
    }

    public record MessageResponse(String message) {
    }
}
