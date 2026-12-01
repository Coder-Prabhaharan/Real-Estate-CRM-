package com.estatehub.crm.controller;

import com.estatehub.crm.common.ApiResponse;
import com.estatehub.crm.common.PageResponse;
import com.estatehub.crm.dto.NotificationDtos;
import com.estatehub.crm.service.NotificationService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public ApiResponse<PageResponse<NotificationDtos.Response>> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size) {
        return ApiResponse.ok(PageResponse.of(notificationService.page(page, size)));
    }

    @GetMapping("/latest")
    public ApiResponse<List<NotificationDtos.Response>> latest() {
        return ApiResponse.ok(notificationService.latest());
    }

    @GetMapping("/unread-count")
    public ApiResponse<NotificationDtos.UnreadCount> unreadCount() {
        return ApiResponse.ok(new NotificationDtos.UnreadCount(notificationService.unreadCount()));
    }

    @PatchMapping("/{id}/read")
    public ApiResponse<Void> markRead(@PathVariable Long id) {
        notificationService.markRead(id);
        return ApiResponse.ok("Notification marked as read", null);
    }

    @PatchMapping("/read-all")
    public ApiResponse<NotificationDtos.UnreadCount> markAllRead() {
        int updated = notificationService.markAllRead();
        return ApiResponse.ok("Marked " + updated + " notification(s) as read",
                new NotificationDtos.UnreadCount(notificationService.unreadCount()));
    }
}
