package com.campusflow.dto;

import com.campusflow.entity.ComplaintStatus;
import com.campusflow.entity.Priority;
import com.campusflow.entity.SeverityLevel;
import jakarta.validation.constraints.*;
import java.time.LocalDateTime;
import java.util.List;

public class ComplaintDto {

    public static class CreateRequest {
        @NotNull(message = "Category is required")
        private Long categoryId;

        @NotBlank(message = "Title is required")
        @Size(min = 5, max = 180)
        private String title;

        @NotBlank(message = "Description is required")
        @Size(min = 10)
        private String description;

        @NotBlank(message = "Location / building is required")
        private String locationBuilding;

        private String roomOrArea;

        private SeverityLevel severityLevel = SeverityLevel.MODERATE;

        private Priority priority;

        private String attachmentUrl;

        private String targetDepartment;

        private Long assignedStaffId;

        public Long getCategoryId() { return categoryId; }
        public void setCategoryId(Long categoryId) { this.categoryId = categoryId; }
        public String getTitle() { return title; }
        public void setTitle(String title) { this.title = title; }
        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }
        public String getLocationBuilding() { return locationBuilding; }
        public void setLocationBuilding(String locationBuilding) { this.locationBuilding = locationBuilding; }
        public String getRoomOrArea() { return roomOrArea; }
        public void setRoomOrArea(String roomOrArea) { this.roomOrArea = roomOrArea; }
        public SeverityLevel getSeverityLevel() { return severityLevel; }
        public void setSeverityLevel(SeverityLevel severityLevel) { this.severityLevel = severityLevel; }
        public Priority getPriority() { return priority; }
        public void setPriority(Priority priority) { this.priority = priority; }
        public String getAttachmentUrl() { return attachmentUrl; }
        public void setAttachmentUrl(String attachmentUrl) { this.attachmentUrl = attachmentUrl; }
        public String getTargetDepartment() { return targetDepartment; }
        public void setTargetDepartment(String targetDepartment) { this.targetDepartment = targetDepartment; }
        public Long getAssignedStaffId() { return assignedStaffId; }
        public void setAssignedStaffId(Long assignedStaffId) { this.assignedStaffId = assignedStaffId; }
    }

    public static class AssignRequest {
        @NotNull(message = "Staff ID is required")
        private Long staffId;
        private Priority priorityOverride;
        private String assignmentNotes;

        public Long getStaffId() { return staffId; }
        public void setStaffId(Long staffId) { this.staffId = staffId; }
        public Priority getPriorityOverride() { return priorityOverride; }
        public void setPriorityOverride(Priority priorityOverride) { this.priorityOverride = priorityOverride; }
        public String getAssignmentNotes() { return assignmentNotes; }
        public void setAssignmentNotes(String assignmentNotes) { this.assignmentNotes = assignmentNotes; }
    }

    public static class StatusUpdateRequest {
        @NotNull(message = "Status is required")
        private ComplaintStatus status;
        private Priority priorityOverride;
        private String remarks;

        public ComplaintStatus getStatus() { return status; }
        public void setStatus(ComplaintStatus status) { this.status = status; }
        public Priority getPriorityOverride() { return priorityOverride; }
        public void setPriorityOverride(Priority priorityOverride) { this.priorityOverride = priorityOverride; }
        public String getRemarks() { return remarks; }
        public void setRemarks(String remarks) { this.remarks = remarks; }
    }

    public static class ResolveRequest {
        @NotBlank(message = "Resolution remarks are required")
        private String resolutionRemarks;
        private String resolutionImageUrl;

        public String getResolutionRemarks() { return resolutionRemarks; }
        public void setResolutionRemarks(String resolutionRemarks) { this.resolutionRemarks = resolutionRemarks; }
        public String getResolutionImageUrl() { return resolutionImageUrl; }
        public void setResolutionImageUrl(String resolutionImageUrl) { this.resolutionImageUrl = resolutionImageUrl; }
    }

    public static class ReopenRequest {
        @NotBlank(message = "Reason for reopening is required")
        private String reason;

        public String getReason() { return reason; }
        public void setReason(String reason) { this.reason = reason; }
    }

    public static class HistoryItem {
        public Long id;
        public ComplaintStatus previousStatus;
        public ComplaintStatus newStatus;
        public String remarks;
        public String changedByName;
        public String changedByRole;
        public LocalDateTime createdAt;
    }

    public static class FeedbackItem {
        public Long id;
        public Integer rating;
        public String comments;
        public LocalDateTime createdAt;
    }

    public static class DuplicateWarningItem {
        public Long id;
        public String ticketCode;
        public String title;
        public ComplaintStatus status;
        public LocalDateTime createdAt;
    }

    public static class Response {
        public Long id;
        public String ticketCode;
        public String title;
        public String description;
        public Long categoryId;
        public String categoryName;
        public Long studentId;
        public String studentName;
        public String studentRollNumber;
        public String studentDepartment;
        public Long submittedByUserId;
        public String submittedByName;
        public String submittedByRole;
        public Long assignedStaffId;
        public String assignedStaffName;
        public String assignedStaffSpecialization;
        public String assignedStaffDepartment;
        public String locationBuilding;
        public String roomOrArea;
        public String targetDepartment;
        public SeverityLevel severityLevel;
        public Priority suggestedPriority;
        public Priority priority;
        public ComplaintStatus status;
        public String attachmentUrl;
        public String resolutionRemarks;
        public String resolutionImageUrl;
        public LocalDateTime slaDueAt;
        public LocalDateTime assignedAt;
        public LocalDateTime resolvedAt;
        public Long resolutionDurationMinutes;
        public boolean overdue;
        public Integer reopenedCount;
        public LocalDateTime createdAt;
        public LocalDateTime updatedAt;
        public List<HistoryItem> history;
        public FeedbackItem feedback;
    }
}
