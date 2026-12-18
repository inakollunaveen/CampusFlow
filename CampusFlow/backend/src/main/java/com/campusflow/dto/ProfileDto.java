package com.campusflow.dto;

import jakarta.validation.constraints.*;

public class ProfileDto {
    public static class StudentProfileResponse {
        public Long id;
        public Long userId;
        public String fullName;
        public String email;
        public String phone;
        public String studentRollNumber;
        public String department;
        public Integer academicYear;
        public String hostelBlock;
        public String roomNumber;
    }

    public static class UpdateStudentProfileRequest {
        @NotBlank private String fullName;
        private String phone;
        @NotBlank private String department;
        @NotNull @Min(1) @Max(6) private Integer academicYear;
        private String hostelBlock;
        private String roomNumber;

        public String getFullName() { return fullName; }
        public void setFullName(String fullName) { this.fullName = fullName; }
        public String getPhone() { return phone; }
        public void setPhone(String phone) { this.phone = phone; }
        public String getDepartment() { return department; }
        public void setDepartment(String department) { this.department = department; }
        public Integer getAcademicYear() { return academicYear; }
        public void setAcademicYear(Integer academicYear) { this.academicYear = academicYear; }
        public String getHostelBlock() { return hostelBlock; }
        public void setHostelBlock(String hostelBlock) { this.hostelBlock = hostelBlock; }
        public String getRoomNumber() { return roomNumber; }
        public void setRoomNumber(String roomNumber) { this.roomNumber = roomNumber; }
    }
}
