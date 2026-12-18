package com.campusflow.service;

import com.campusflow.dto.NotificationDto;
import com.campusflow.entity.Complaint;
import com.campusflow.entity.NotificationType;
import com.campusflow.entity.User;

import java.util.List;

public interface NotificationService {
    void notifyUser(User user, Complaint complaint, String title, String message, NotificationType type);
    List<NotificationDto> getUserNotifications(String email);
    NotificationDto markAsRead(Long notificationId, String email);
}
