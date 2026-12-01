package com.estatehub.crm.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public final class LeadDtos {

    private LeadDtos() {
    }

    public record Request(
            @NotBlank(message = "Customer name is required")
            @Size(max = 120)
            String customerName,

            @Email(message = "Enter a valid email address")
            @Size(max = 150)
            String email,

            @NotBlank(message = "Phone number is required")
            @Pattern(regexp = "^[+0-9()\\-\\s]{7,20}$", message = "Enter a valid phone number")
            String phone,

            @Pattern(regexp = "^$|^[+0-9()\\-\\s]{7,20}$", message = "Enter a valid alternative phone")
            String alternativePhone,

            Long interestedPropertyId,

            @Pattern(regexp = "^$|^(?:APARTMENT|INDEPENDENT_HOUSE|VILLA|RESIDENTIAL_LAND|COMMERCIAL|OFFICE_SPACE|SHOP|AGRICULTURAL_LAND)$",
                    message = "Invalid property type")
            String propertyType,

            @DecimalMin(value = "0.0", message = "Budget cannot be negative")
            BigDecimal budget,

            @Size(max = 150)
            String preferredLocation,

            @NotBlank(message = "Lead source is required")
            @Pattern(regexp = "^(?:WEBSITE|FACEBOOK|INSTAGRAM|GOOGLE_ADS|REFERRAL|WALK_IN|PHONE_CALL|OTHER)$",
                    message = "Invalid lead source")
            String leadSource,

            Long assignedAgentId,

            @Pattern(regexp = "^(?:NEW|CONTACTED|INTERESTED|SITE_VISIT_SCHEDULED|NEGOTIATION|CONVERTED|LOST)$",
                    message = "Invalid lead status")
            String status,

            @Pattern(regexp = "^(?:HIGH|MEDIUM|LOW)$", message = "Invalid priority")
            String priority,

            LocalDate followUpDate,

            @Size(max = 3000)
            String notes
    ) {
    }

    public record Response(
            Long id,
            String leadCode,
            String customerName,
            String email,
            String phone,
            String alternativePhone,
            Long interestedPropertyId,
            String interestedPropertyTitle,
            String propertyType,
            BigDecimal budget,
            String preferredLocation,
            String leadSource,
            Long assignedAgentId,
            String assignedAgentName,
            String status,
            String priority,
            LocalDate followUpDate,
            String notes,
            String createdByName,
            boolean hasCustomer,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {
    }

    public record DetailResponse(Response lead, List<HistoryResponse> history, List<FollowUpDtos.Response> followUps) {
    }

    public record HistoryResponse(Long id, String status, String remarks, String changedByName, LocalDateTime createdAt) {
    }

    public record StatusRequest(
            @NotBlank(message = "Status is required")
            @Pattern(regexp = "^(?:NEW|CONTACTED|INTERESTED|SITE_VISIT_SCHEDULED|NEGOTIATION|CONVERTED|LOST)$",
                    message = "Invalid lead status")
            String status,

            @Size(max = 500)
            String remarks
    ) {
    }

    public record AssignRequest(
            @jakarta.validation.constraints.NotNull(message = "Agent is required")
            Long agentId,

            @Size(max = 300)
            String remarks
    ) {
    }

    public record ConvertRequest(
            @Size(max = 300) String address,
            @Size(max = 80) String city,
            @Pattern(regexp = "^(?:BUYER|SELLER|TENANT|LANDLORD)$", message = "Invalid customer type") String customerType,
            @Size(max = 2000) String notes
    ) {
    }

    public record NoteRequest(
            @NotBlank(message = "Note is required")
            @Size(max = 3000)
            String note
    ) {
    }
}
