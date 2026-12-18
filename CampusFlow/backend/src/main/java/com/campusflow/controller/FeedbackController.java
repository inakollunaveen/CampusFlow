package com.campusflow.controller;

import com.campusflow.dto.ApiResponse;
import com.campusflow.dto.ComplaintDto;
import com.campusflow.dto.FeedbackDto;
import com.campusflow.service.FeedbackService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/feedback")
public class FeedbackController {

    private final FeedbackService feedbackService;

    public FeedbackController(FeedbackService feedbackService) {
        this.feedbackService = feedbackService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('STUDENT', 'STAFF')")
    public ResponseEntity<ApiResponse<ComplaintDto.FeedbackItem>> submitFeedback(
            Authentication auth,
            @Valid @RequestBody FeedbackDto.CreateFeedbackRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Feedback submitted.", feedbackService.submitFeedback(auth.getName(), request)));
    }
}
