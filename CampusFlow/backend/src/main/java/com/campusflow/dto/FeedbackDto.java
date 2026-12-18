package com.campusflow.dto;

import jakarta.validation.constraints.*;

public class FeedbackDto {
    public static class CreateFeedbackRequest {
        @NotNull(message = "Complaint ID is required")
        private Long complaintId;

        @NotNull(message = "Rating is required")
        @Min(1) @Max(5)
        private Integer rating;

        @Size(max = 1000)
        private String comments;

        public Long getComplaintId() { return complaintId; }
        public void setComplaintId(Long complaintId) { this.complaintId = complaintId; }
        public Integer getRating() { return rating; }
        public void setRating(Integer rating) { this.rating = rating; }
        public String getComments() { return comments; }
        public void setComments(String comments) { this.comments = comments; }
    }
}
