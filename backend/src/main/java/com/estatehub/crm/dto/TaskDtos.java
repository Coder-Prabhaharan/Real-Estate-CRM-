package com.estatehub.crm.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;

public final class TaskDtos {

    private TaskDtos() {
    }

    public record Request(
            @NotBlank(message = "Task title is required")
            @Size(max = 180)
            String title,

            @Size(max = 3000)
            String description,

            Long assignedToId,

            @NotNull(message = "Due date is required")
            LocalDateTime dueDate,

            @Pattern(regexp = "^(?:HIGH|MEDIUM|LOW)$", message = "Invalid priority")
            String priority,

            @Pattern(regexp = "^(?:PENDING|IN_PROGRESS|COMPLETED|CANCELLED)$", message = "Invalid status")
            String status
    ) {
    }

    public record Response(
            Long id,
            String title,
            String description,
            Long assignedToId,
            String assignedToName,
            LocalDateTime dueDate,
            String priority,
            String status,
            boolean overdue,
            String createdByName,
            LocalDateTime createdAt
    ) {
    }

    public record StatusRequest(
            @NotBlank(message = "Status is required")
            @Pattern(regexp = "^(?:PENDING|IN_PROGRESS|COMPLETED|CANCELLED)$", message = "Invalid status")
            String status
    ) {
    }
}
