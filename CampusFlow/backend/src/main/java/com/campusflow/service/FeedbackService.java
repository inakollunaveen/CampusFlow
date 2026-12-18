package com.campusflow.service;

import com.campusflow.dto.ComplaintDto;
import com.campusflow.dto.FeedbackDto;

public interface FeedbackService {
    ComplaintDto.FeedbackItem submitFeedback(String studentEmail, FeedbackDto.CreateFeedbackRequest request);
}
