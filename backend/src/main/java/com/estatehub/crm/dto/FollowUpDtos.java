package com.estatehub.crm.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class FollowUpDtos {

    private FollowUpDtos() {
    }

    public record Request(
            @NotBlank(message = "Follow-up title is required")
            @Size(max = 180)
            String title,

            @Size(max = 3000)
            String description,

            Long leadId,
            Long customerId,
            Long propertyId,
            Long assignedToId,

            @NotNull(message = "Follow-up date is required")
            LocalDateTime followUpDate,

            @Pattern(regexp = "^(?:CALL|MEETING|SITE_VISIT|EMAIL|WHATSAPP)$", message = "Invalid follow-up type")
            String followUpType,

            @Pattern(regexp = "^(?:PENDING|IN_PROGRESS|COMPLETED|CANCELLED)$", message = "Invalid status")
            String status,

            Boolean reminder,

            @Size(max = 500)
            String outcome
    ) {
    }

    public record Response(
            Long id,
            String title,
            String description,
            Long leadId,
            String leadCode,
            String leadCustomerName,
            Long customerId,
            String customerName,
            Long propertyId,
            String propertyTitle,
            Long assignedToId,
            String assignedToName,
            LocalDateTime followUpDate,
            String followUpType,
            String status,
            boolean reminder,
            String outcome,
            boolean overdue,
            LocalDateTime createdAt
    ) {
    }

    public record StatusRequest(
            @NotBlank(message = "Status is required")
            @Pattern(regexp = "^(?:PENDING|IN_PROGRESS|COMPLETED|CANCELLED)$", message = "Invalid status")
            String status,

            @Size(max = 500)
            String outcome
    ) {
    }
}
