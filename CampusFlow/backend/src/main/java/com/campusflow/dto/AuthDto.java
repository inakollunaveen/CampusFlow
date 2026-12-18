package com.campusflow.dto;

import com.campusflow.entity.Role;
import jakarta.validation.constraints.*;

public class AuthDto {

    public static class RegisterRequest {
        @NotBlank(message = "Full name is required")
        @Size(min = 2, max = 120)
        private String fullName;

        @NotBlank(message = "Email is required")
        @Email(message = "Valid campus email is required")
        private String email;

        @NotBlank(message = "Password is required")
        @Size(min = 8, message = "Password must be at least 8 characters")
        private String password;

        private String phone;

        @NotBlank(message = "Roll number is required")
        private String studentRollNumber;

        @NotBlank(message = "Department is required")
        private String department;

        @NotNull(message = "Academic year is required")
        @Min(1) @Max(6)
        private Integer academicYear;

        private String hostelBlock;
        private String roomNumber;

        public String getFullName() { return fullName; }
        public void setFullName(String fullName) { this.fullName = fullName; }
        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
        public String getPassword() { return password; }
        public void setPassword(String password) { this.password = password; }
        public String getPhone() { return phone; }
        public void setPhone(String phone) { this.phone = phone; }
        public String getStudentRollNumber() { return studentRollNumber; }
        public void setStudentRollNumber(String studentRollNumber) { this.studentRollNumber = studentRollNumber; }
        public String getDepartment() { return department; }
        public void setDepartment(String department) { this.department = department; }
        public Integer getAcademicYear() { return academicYear; }
        public void setAcademicYear(Integer academicYear) { this.academicYear = academicYear; }
        public String getHostelBlock() { return hostelBlock; }
        public void setHostelBlock(String hostelBlock) { this.hostelBlock = hostelBlock; }
        public String getRoomNumber() { return roomNumber; }
        public void setRoomNumber(String roomNumber) { this.roomNumber = roomNumber; }
    }

    public static class LoginRequest {
        @NotBlank(message = "Email is required")
        @Email
        private String email;

        @NotBlank(message = "Password is required")
        private String password;

        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
        public String getPassword() { return password; }
        public void setPassword(String password) { this.password = password; }
    }

    public static class AuthResponse {
        private String token;
        private Long userId;
        private String fullName;
        private String email;
        private Role role;

        public AuthResponse(String token, Long userId, String fullName, String email, Role role) {
            this.token = token;
            this.userId = userId;
            this.fullName = fullName;
            this.email = email;
            this.role = role;
        }

        public String getToken() { return token; }
        public Long getUserId() { return userId; }
        public String getFullName() { return fullName; }
        public String getEmail() { return email; }
        public Role getRole() { return role; }
    }
}
