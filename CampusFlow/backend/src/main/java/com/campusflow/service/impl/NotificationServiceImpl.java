package com.campusflow.service.impl;

import com.campusflow.dto.NotificationDto;
import com.campusflow.entity.Complaint;
import com.campusflow.entity.Notification;
import com.campusflow.entity.NotificationType;
import com.campusflow.entity.User;
import com.campusflow.exception.ResourceNotFoundException;
import com.campusflow.exception.UnauthorizedException;
import com.campusflow.repository.NotificationRepository;
import com.campusflow.repository.UserRepository;
import com.campusflow.service.NotificationService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class NotificationServiceImpl implements NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;

    public NotificationServiceImpl(NotificationRepository notificationRepository, UserRepository userRepository) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
    }

    @Override
    @Transactional
    public void notifyUser(User user, Complaint complaint, String title, String message, NotificationType type) {
        Notification notification = new Notification();
        notification.setUser(user);
        notification.setComplaint(complaint);
        notification.setTitle(title);
        notification.setMessage(message);
        notification.setEventType(type);
        notification.setRead(false);
        notificationRepository.save(notification);
    }

    @Override
    public List<NotificationDto> getUserNotifications(String email) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(user.getId())
                .stream()
                .map(this::toDto)
                .toList();
    }

    @Override
    @Transactional
    public NotificationDto markAsRead(Long notificationId, String email) {
        Notification notification = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found."));
        if (!notification.getUser().getEmail().equalsIgnoreCase(email)) {
            throw new UnauthorizedException("Cannot modify another user's notification.");
        }
        notification.setRead(true);
        return toDto(notificationRepository.save(notification));
    }

    private NotificationDto toDto(Notification n) {
        NotificationDto dto = new NotificationDto();
        dto.id = n.getId();
        dto.complaintId = n.getComplaint() != null ? n.getComplaint().getId() : null;
        dto.title = n.getTitle();
        dto.message = n.getMessage();
        dto.eventType = n.getEventType();
        dto.read = n.isRead();
        dto.createdAt = n.getCreatedAt();
        return dto;
    }
}
