package com.estatehub.crm.service;

import com.estatehub.crm.dto.AuthDtos;
import com.estatehub.crm.entity.Employee;
import com.estatehub.crm.entity.Role;
import com.estatehub.crm.entity.User;
import com.estatehub.crm.exception.BadRequestException;
import com.estatehub.crm.exception.ResourceNotFoundException;
import com.estatehub.crm.repository.EmployeeRepository;
import com.estatehub.crm.repository.RoleRepository;
import com.estatehub.crm.repository.UserRepository;
import com.estatehub.crm.security.CurrentUserService;
import com.estatehub.crm.security.JwtService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final EmployeeRepository employeeRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final CurrentUserService currentUserService;
    private final ActivityLogService activityLogService;
    private final CodeGenerator codeGenerator;

    @Value("${app.reset-token-ttl-minutes:30}")
    private long resetTokenTtlMinutes;

    @Value("${app.reset-token-expose:true}")
    private boolean exposeResetToken;

    public AuthService(UserRepository userRepository, RoleRepository roleRepository,
                       EmployeeRepository employeeRepository, PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager, JwtService jwtService,
                       CurrentUserService currentUserService, ActivityLogService activityLogService,
                       CodeGenerator codeGenerator) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.employeeRepository = employeeRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.currentUserService = currentUserService;
        this.activityLogService = activityLogService;
        this.codeGenerator = codeGenerator;
    }

    @Transactional
    public AuthDtos.LoginResponse login(AuthDtos.LoginRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.email().trim(), request.password()));

        User user = userRepository.findByEmailIgnoreCase(request.email().trim())
                .orElseThrow(() -> new BadRequestException("Invalid email or password"));

        if (!"ACTIVE".equalsIgnoreCase(user.getStatus())) {
            throw new BadRequestException("Your account has been deactivated. Contact your administrator.");
        }

        user.setLastLoginAt(LocalDateTime.now());
        userRepository.save(user);
        activityLogService.log(user, "LOGIN", "USER", user.getId(), user.getFullName() + " signed in to the CRM.");

        String token = jwtService.generateToken(user);
        return new AuthDtos.LoginResponse(token, "Bearer", jwtService.getExpirationSeconds(),
                toProfile(user));
    }

    @Transactional
    public AuthDtos.UserProfile register(AuthDtos.RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new BadRequestException("An account with this email already exists");
        }

        Role role = roleRepository.findByName("SALES_AGENT")
                .orElseThrow(() -> new ResourceNotFoundException("Role SALES_AGENT is not configured"));

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.password()));
        user.setPhone(request.phone());
        user.setRole(role);
        user.setStatus("ACTIVE");
        user = userRepository.save(user);

        Employee employee = new Employee();
        employee.setEmployeeCode(codeGenerator.nextEmployeeCode());
        employee.setFullName(user.getFullName());
        employee.setEmail(email);
        employee.setPhone(request.phone() == null || request.phone().isBlank() ? "+91 00000 00000" : request.phone());
        employee.setDesignation(request.designation() == null || request.designation().isBlank()
                ? "Sales Agent" : request.designation());
        employee.setDepartment(request.department() == null || request.department().isBlank()
                ? "Sales" : request.department());
        employee.setDateOfJoining(LocalDate.now());
        employee.setStatus("ACTIVE");
        employee.setUser(user);
        employeeRepository.save(employee);

        activityLogService.log(user, "CREATE", "USER", user.getId(),
                "New sales agent account created for " + user.getFullName() + ".");
        return toProfile(user);
    }

    @Transactional
    public AuthDtos.ForgotPasswordResponse forgotPassword(AuthDtos.ForgotPasswordRequest request) {
        User user = userRepository.findByEmailIgnoreCase(request.email().trim())
                .orElseThrow(() -> new ResourceNotFoundException("No account found with this email address"));

        String token = UUID.randomUUID().toString().replace("-", "");
        LocalDateTime expiry = LocalDateTime.now().plusMinutes(resetTokenTtlMinutes);
        user.setResetToken(token);
        user.setResetTokenExpiry(expiry);
        userRepository.save(user);

        activityLogService.log(user, "REQUEST_RESET", "USER", user.getId(),
                "Password reset requested for " + user.getEmail() + ".");

        String message = "Password reset link generated. It expires in " + resetTokenTtlMinutes + " minutes.";
        if (!exposeResetToken) {
            token = null;
        }
        return new AuthDtos.ForgotPasswordResponse(message, token, expiry);
    }

    @Transactional
    public AuthDtos.MessageResponse resetPassword(AuthDtos.ResetPasswordRequest request) {
        User user = userRepository.findByResetToken(request.token())
                .orElseThrow(() -> new BadRequestException("This reset link is invalid or has already been used"));

        if (user.getResetTokenExpiry() == null || user.getResetTokenExpiry().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("This reset link has expired. Please request a new one.");
        }

        user.setPassword(passwordEncoder.encode(request.newPassword()));
        user.setResetToken(null);
        user.setResetTokenExpiry(null);
        userRepository.save(user);

        activityLogService.log(user, "RESET_PASSWORD", "USER", user.getId(),
                "Password reset completed for " + user.getEmail() + ".");
        return new AuthDtos.MessageResponse("Your password has been reset. You can sign in now.");
    }

    @Transactional
    public AuthDtos.MessageResponse changePassword(AuthDtos.ChangePasswordRequest request) {
        User user = currentUserService.getCurrentUser();
        if (!passwordEncoder.matches(request.currentPassword(), user.getPassword())) {
            throw new BadRequestException("Your current password is incorrect");
        }
        user.setPassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);
        activityLogService.log("UPDATE", "USER", user.getId(), "Password changed for " + user.getEmail() + ".");
        return new AuthDtos.MessageResponse("Password updated successfully");
    }

    @Transactional(readOnly = true)
    public AuthDtos.UserProfile me() {
        return toProfile(currentUserService.getCurrentUser());
    }

    @Transactional
    public AuthDtos.UserProfile updateProfile(AuthDtos.UpdateProfileRequest request) {
        User user = currentUserService.getCurrentUser();
        user.setFullName(request.fullName().trim());
        user.setPhone(request.phone());
        if (request.avatar() != null) {
            user.setAvatar(request.avatar());
        }
        userRepository.save(user);

        employeeRepository.findByUserId(user.getId()).ifPresent(employee -> {
            employee.setFullName(user.getFullName());
            employee.setPhone(user.getPhone());
            employeeRepository.save(employee);
        });

        activityLogService.log("UPDATE", "USER", user.getId(), "Updated profile details for " + user.getEmail() + ".");
        return toProfile(user);
    }

    public AuthDtos.UserProfile toProfile(User user) {
        String employeeCode = employeeRepository.findByUserId(user.getId())
                .map(Employee::getEmployeeCode)
                .orElse(null);
        return new AuthDtos.UserProfile(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getAvatar(),
                user.getRole().getName(),
                user.getStatus(),
                employeeCode,
                user.getLastLoginAt()
        );
    }
}
