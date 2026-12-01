package com.estatehub.crm.service;

import com.estatehub.crm.dto.NotificationDtos;
import com.estatehub.crm.entity.Notification;
import com.estatehub.crm.entity.User;
import com.estatehub.crm.mapper.ApiMappers;
import com.estatehub.crm.repository.NotificationRepository;
import com.estatehub.crm.repository.UserRepository;
import com.estatehub.crm.security.CurrentUserService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final CurrentUserService currentUserService;

    public NotificationService(NotificationRepository notificationRepository, UserRepository userRepository,
                               CurrentUserService currentUserService) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public void notifyUser(User user, String title, String message, String type, String referenceType, Long referenceId) {
        if (user == null) return;
        Notification notification = new Notification();
        notification.setUser(user);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setType(type);
        notification.setReferenceType(referenceType);
        notification.setReferenceId(referenceId);
        notificationRepository.save(notification);
    }

    @Transactional
    public void notifyAdmins(String title, String message, String type, String referenceType, Long referenceId) {
        List<User> admins = userRepository.findAllByRoleNameOrderByFullNameAsc("ADMIN");
        admins.addAll(userRepository.findAllByRoleNameOrderByFullNameAsc("SUPER_ADMIN"));
        for (User admin : admins) {
            notifyUser(admin, title, message, type, referenceType, referenceId);
        }
    }

    @Transactional(readOnly = true)
    public Page<NotificationDtos.Response> page(int page, int size) {
        return notificationRepository
                .findByUserIdOrderByCreatedAtDesc(currentUserService.getCurrentUserId(), PageRequest.of(page, size))
                .map(ApiMappers::toNotification);
    }

    @Transactional(readOnly = true)
    public List<NotificationDtos.Response> latest() {
        return notificationRepository.findTop10ByUserIdOrderByCreatedAtDesc(currentUserService.getCurrentUserId())
                .stream().map(ApiMappers::toNotification).toList();
    }

    @Transactional(readOnly = true)
    public long unreadCount() {
        return notificationRepository.countByUserIdAndIsReadFalse(currentUserService.getCurrentUserId());
    }

    @Transactional
    public void markRead(Long id) {
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new com.estatehub.crm.exception.ResourceNotFoundException("Notification", id));
        if (!notification.getUser().getId().equals(currentUserService.getCurrentUserId())) {
            throw new AccessDeniedException("This notification belongs to another user");
        }
        notification.setRead(true);
        notificationRepository.save(notification);
    }

    @Transactional
    public int markAllRead() {
        return notificationRepository.markAllRead(currentUserService.getCurrentUserId());
    }
}
