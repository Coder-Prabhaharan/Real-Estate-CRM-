package com.estatehub.crm.service;

import com.estatehub.crm.dto.ActivityDtos;
import com.estatehub.crm.entity.ActivityLog;
import com.estatehub.crm.entity.User;
import com.estatehub.crm.mapper.ApiMappers;
import com.estatehub.crm.repository.ActivityLogRepository;
import com.estatehub.crm.security.CurrentUserService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

import java.util.List;

@Service
public class ActivityLogService {

    private final ActivityLogRepository activityLogRepository;
    private final CurrentUserService currentUserService;

    public ActivityLogService(ActivityLogRepository activityLogRepository, CurrentUserService currentUserService) {
        this.activityLogRepository = activityLogRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public void log(String action, String entityType, Long entityId, String description) {
        try {
            log(currentUserService.getCurrentUser(), action, entityType, entityId, description);
        } catch (Exception ignored) {
            // Never let logging break a business operation.
        }
    }

    @Transactional
    public void log(User user, String action, String entityType, Long entityId, String description) {
        ActivityLog activityLog = new ActivityLog();
        activityLog.setUser(user);
        activityLog.setAction(action);
        activityLog.setEntityType(entityType);
        activityLog.setEntityId(entityId);
        activityLog.setDescription(description);
        activityLog.setIpAddress(resolveIp());
        activityLogRepository.save(activityLog);
    }

    @Transactional(readOnly = true)
    public List<ActivityDtos.Response> recent() {
        return activityLogRepository.findTop8ByOrderByCreatedAtDesc().stream()
                .map(ApiMappers::toActivity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ActivityDtos.Response> recentForCurrentUser() {
        if (!currentUserService.isAdmin()) {
            return activityLogRepository.findTop8ByUserIdOrderByCreatedAtDesc(currentUserService.getCurrentUserId())
                    .stream().map(ApiMappers::toActivity).toList();
        }
        return recent();
    }

    @Transactional(readOnly = true)
    public org.springframework.data.domain.Page<ActivityDtos.Response> page(int page, int size) {
        return activityLogRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(page, size))
                .map(ApiMappers::toActivity);
    }

    private String resolveIp() {
        try {
            ServletRequestAttributes attributes =
                    (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
            if (attributes != null) {
                HttpServletRequest request = attributes.getRequest();
                String forwarded = request.getHeader("X-Forwarded-For");
                if (forwarded != null && !forwarded.isBlank()) {
                    return forwarded.split(",")[0].trim();
                }
                return request.getRemoteAddr();
            }
        } catch (Exception ignored) {
        }
        return null;
    }
}
