package com.estatehub.crm.dto;

import java.time.LocalDateTime;

public final class ActivityDtos {

    private ActivityDtos() {
    }

    public record Response(
            Long id,
            String userName,
            String action,
            String entityType,
            Long entityId,
            String description,
            String ipAddress,
            LocalDateTime createdAt
    ) {
    }
}
