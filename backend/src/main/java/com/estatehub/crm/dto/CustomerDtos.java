package com.estatehub.crm.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public final class CustomerDtos {

    private CustomerDtos() {
    }

    public record Request(
            @NotBlank(message = "Full name is required")
            @Size(max = 120)
            String fullName,

            @Email(message = "Enter a valid email address")
            @Size(max = 150)
            String email,

            @NotBlank(message = "Phone number is required")
            @Pattern(regexp = "^[+0-9()\\-\\s]{7,20}$", message = "Enter a valid phone number")
            String phone,

            @Size(max = 300)
            String address,

            @Size(max = 80)
            String city,

            @NotBlank(message = "Customer type is required")
            @Pattern(regexp = "^(?:BUYER|SELLER|TENANT|LANDLORD)$", message = "Invalid customer type")
            String customerType,

            Long interestedPropertyId,

            @DecimalMin(value = "0.0", message = "Budget cannot be negative")
            BigDecimal budget,

            Long assignedAgentId,

            @Pattern(regexp = "^(?:ACTIVE|INACTIVE|CONVERTED)$", message = "Invalid customer status")
            String status,

            @Size(max = 3000)
            String notes,

            Long leadId
    ) {
    }

    public record Response(
            Long id,
            String customerCode,
            String fullName,
            String email,
            String phone,
            String address,
            String city,
            String customerType,
            Long interestedPropertyId,
            String interestedPropertyTitle,
            BigDecimal budget,
            Long assignedAgentId,
            String assignedAgentName,
            String status,
            String notes,
            Long leadId,
            String leadCode,
            long dealCount,
            long visitCount,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {
    }

    public record DetailResponse(Response customer, List<FollowUpDtos.Response> followUps,
                                 List<SiteVisitDtos.Response> siteVisits, List<DealDtos.Response> deals,
                                 List<LeadDtos.HistoryResponse> leadHistory) {
    }

    public record StatusRequest(
            @NotBlank(message = "Status is required")
            @Pattern(regexp = "^(?:ACTIVE|INACTIVE|CONVERTED)$", message = "Invalid customer status")
            String status
    ) {
    }
}
