package com.estatehub.crm.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class SiteVisitDtos {

    private SiteVisitDtos() {
    }

    public record Request(
            @NotNull(message = "Customer is required")
            Long customerId,

            @NotNull(message = "Property is required")
            Long propertyId,

            Long agentId,

            @NotNull(message = "Visit date is required")
            LocalDateTime visitDate,

            @Size(max = 3000)
            String remarks,

            @Pattern(regexp = "^(?:SCHEDULED|COMPLETED|CANCELLED|RESCHEDULED)$", message = "Invalid visit status")
            String status,

            @Size(max = 3000)
            String feedback,

            @Min(value = 1, message = "Rating must be between 1 and 5")
            @Max(value = 5, message = "Rating must be between 1 and 5")
            Integer rating
    ) {
    }

    public record Response(
            Long id,
            String visitCode,
            Long customerId,
            String customerName,
            String customerPhone,
            Long propertyId,
            String propertyTitle,
            String propertyCode,
            Long agentId,
            String agentName,
            LocalDateTime visitDate,
            String remarks,
            String status,
            String feedback,
            Integer rating,
            LocalDateTime createdAt
    ) {
    }

    public record StatusRequest(
            @NotBlank(message = "Status is required")
            @Pattern(regexp = "^(?:SCHEDULED|COMPLETED|CANCELLED|RESCHEDULED)$", message = "Invalid visit status")
            String status,

            @Size(max = 3000)
            String feedback,

            @Min(value = 1, message = "Rating must be between 1 and 5")
            @Max(value = 5, message = "Rating must be between 1 and 5")
            Integer rating
    ) {
    }
}
