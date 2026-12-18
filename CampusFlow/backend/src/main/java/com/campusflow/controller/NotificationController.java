package com.campusflow.controller;

import com.campusflow.dto.ApiResponse;
import com.campusflow.dto.NotificationDto;
import com.campusflow.service.NotificationService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<NotificationDto>>> listMyNotifications(Authentication auth) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Notifications loaded.",
                notificationService.getUserNotifications(auth.getName())
        ));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<ApiResponse<NotificationDto>> markRead(@PathVariable Long id, Authentication auth) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Notification marked as read.",
                notificationService.markAsRead(id, auth.getName())
        ));
    }
}
