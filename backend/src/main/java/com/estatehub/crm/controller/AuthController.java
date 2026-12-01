package com.estatehub.crm.controller;

import com.estatehub.crm.common.ApiResponse;
import com.estatehub.crm.dto.AuthDtos;
import com.estatehub.crm.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ApiResponse<AuthDtos.LoginResponse> login(@Valid @RequestBody AuthDtos.LoginRequest request) {
        return ApiResponse.ok("Signed in successfully", authService.login(request));
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthDtos.UserProfile>> register(
            @Valid @RequestBody AuthDtos.RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.created("Your sales agent account is ready", authService.register(request)));
    }

    @PostMapping("/logout")
    public ApiResponse<AuthDtos.MessageResponse> logout() {
        return ApiResponse.ok("Signed out successfully", new AuthDtos.MessageResponse("Signed out successfully"));
    }

    @PostMapping("/forgot-password")
    public ApiResponse<AuthDtos.ForgotPasswordResponse> forgotPassword(
            @Valid @RequestBody AuthDtos.ForgotPasswordRequest request) {
        return ApiResponse.ok("Password reset request received", authService.forgotPassword(request));
    }

    @PostMapping("/reset-password")
    public ApiResponse<AuthDtos.MessageResponse> resetPassword(
            @Valid @RequestBody AuthDtos.ResetPasswordRequest request) {
        return ApiResponse.ok(authService.resetPassword(request));
    }

    @PostMapping("/change-password")
    public ApiResponse<AuthDtos.MessageResponse> changePassword(
            @Valid @RequestBody AuthDtos.ChangePasswordRequest request) {
        return ApiResponse.ok(authService.changePassword(request));
    }

    @GetMapping("/me")
    public ApiResponse<AuthDtos.UserProfile> me() {
        return ApiResponse.ok(authService.me());
    }

    @PutMapping("/me")
    public ApiResponse<AuthDtos.UserProfile> updateProfile(
            @Valid @RequestBody AuthDtos.UpdateProfileRequest request) {
        return ApiResponse.ok("Profile updated successfully", authService.updateProfile(request));
    }
}
