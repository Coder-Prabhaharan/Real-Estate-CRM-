package com.estatehub.crm.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public final class EmployeeDtos {

    private EmployeeDtos() {
    }

    public record Request(
            @NotBlank(message = "Full name is required")
            @Size(max = 120)
            String fullName,

            @NotBlank(message = "Email is required")
            @Email(message = "Enter a valid email address")
            @Size(max = 150)
            String email,

            @NotBlank(message = "Phone number is required")
            @Pattern(regexp = "^[+0-9()\\-\\s]{7,20}$", message = "Enter a valid phone number")
            String phone,

            @NotBlank(message = "Designation is required")
            @Size(max = 80)
            String designation,

            @NotBlank(message = "Department is required")
            @Size(max = 80)
            String department,

            LocalDate dateOfBirth,

            LocalDate dateOfJoining,

            @Size(max = 300)
            String address,

            @DecimalMin(value = "0.0", message = "Salary cannot be negative")
            BigDecimal salary,

            @Pattern(regexp = "^(?:ACTIVE|INACTIVE)$", message = "Invalid employee status")
            String status,

            @Pattern(regexp = "^(?:SUPER_ADMIN|ADMIN|SALES_AGENT)$", message = "Invalid role")
            String role,

            @Size(min = 8, max = 64, message = "Password must be at least 8 characters")
            String password
    ) {
    }

    public record Response(
            Long id,
            String employeeCode,
            String fullName,
            String email,
            String phone,
            String designation,
            String department,
            LocalDate dateOfBirth,
            LocalDate dateOfJoining,
            String address,
            BigDecimal salary,
            String status,
            Long userId,
            String role,
            long assignedLeads,
            long convertedLeads,
            long activeDeals,
            long closedDeals,
            BigDecimal revenue,
            LocalDateTime createdAt
    ) {
    }

    public record StatusRequest(
            @NotBlank(message = "Status is required")
            @Pattern(regexp = "^(?:ACTIVE|INACTIVE)$", message = "Invalid employee status")
            String status
    ) {
    }

    public record PerformanceResponse(
            Long employeeId,
            String employeeCode,
            String employeeName,
            String designation,
            String department,
            long totalLeads,
            long convertedLeads,
            long siteVisits,
            long dealsWon,
            BigDecimal revenue,
            double conversionRate
    ) {
    }
}
