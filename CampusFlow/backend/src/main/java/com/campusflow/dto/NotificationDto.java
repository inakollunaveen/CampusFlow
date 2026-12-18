package com.campusflow.dto;

import com.campusflow.entity.NotificationType;
import java.time.LocalDateTime;

public class NotificationDto {
    public Long id;
    public Long complaintId;
    public String title;
    public String message;
    public NotificationType eventType;
    public boolean read;
    public LocalDateTime createdAt;
}
