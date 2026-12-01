package com.estatehub.crm.dto;

import java.time.LocalDateTime;

public final class NotificationDtos {

    private NotificationDtos() {
    }

    public record Response(
            Long id,
            String title,
            String message,
            String type,
            String referenceType,
            Long referenceId,
            boolean isRead,
            String timeAgo,
            LocalDateTime createdAt
    ) {
    }

    public record UnreadCount(long count) {
    }
}
