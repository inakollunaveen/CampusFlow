package com.campusflow.dto;

import com.campusflow.entity.Priority;
import com.campusflow.entity.StaffAvailability;
import jakarta.validation.constraints.*;
import java.util.List;
import java.util.Map;

public class AdminDto {

    public static class DashboardSummary {
        public long totalComplaints;
        public long pendingComplaints;
        public long inProgressComplaints;
        public long resolvedComplaints;
        public long rejectedComplaints;
        public long overdueComplaints;
        public double averageResolutionHours;
    }

    public static class AnalyticsReport {
        public List<Map<String, Object>> byCategory;
        public List<Map<String, Object>> byStatus;
        public List<Map<String, Object>> monthlyTrend;
        public List<Map<String, Object>> staffPerformance;
        public double averageResolutionHours;
        public double slaComplianceRate;
    }

    public static class CategoryRequest {
        @NotBlank
        private String name;
        private String description;
        @NotNull
        private Priority defaultPriority;
        @NotNull @Min(1)
        private Integer slaHours;
        private boolean active = true;

        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }
        public Priority getDefaultPriority() { return defaultPriority; }
        public void setDefaultPriority(Priority defaultPriority) { this.defaultPriority = defaultPriority; }
        public Integer getSlaHours() { return slaHours; }
        public void setSlaHours(Integer slaHours) { this.slaHours = slaHours; }
        public boolean isActive() { return active; }
        public void setActive(boolean active) { this.active = active; }
    }

    public static class CreateStaffRequest {
        @NotBlank private String fullName;
        @NotBlank @Email private String email;
        @NotBlank @Size(min = 8) private String password;
        private String phone;
        @NotBlank private String employeeCode;
        @NotBlank private String specialization;
        @NotBlank private String department;
        private StaffAvailability availabilityStatus = StaffAvailability.AVAILABLE;

        public String getFullName() { return fullName; }
        public void setFullName(String fullName) { this.fullName = fullName; }
        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
        public String getPassword() { return password; }
        public void setPassword(String password) { this.password = password; }
        public String getPhone() { return phone; }
        public void setPhone(String phone) { this.phone = phone; }
        public String getEmployeeCode() { return employeeCode; }
        public void setEmployeeCode(String employeeCode) { this.employeeCode = employeeCode; }
        public String getSpecialization() { return specialization; }
        public void setSpecialization(String specialization) { this.specialization = specialization; }
        public String getDepartment() { return department; }
        public void setDepartment(String department) { this.department = department; }
        public StaffAvailability getAvailabilityStatus() { return availabilityStatus; }
        public void setAvailabilityStatus(StaffAvailability availabilityStatus) { this.availabilityStatus = availabilityStatus; }
    }
}
