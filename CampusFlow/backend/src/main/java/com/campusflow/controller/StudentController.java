package com.campusflow.controller;

import com.campusflow.dto.ApiResponse;
import com.campusflow.dto.ProfileDto;
import com.campusflow.service.StudentService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/students")
@PreAuthorize("hasRole('STUDENT')")
public class StudentController {

    private final StudentService studentService;

    public StudentController(StudentService studentService) {
        this.studentService = studentService;
    }

    @GetMapping("/profile")
    public ResponseEntity<ApiResponse<ProfileDto.StudentProfileResponse>> getProfile(Authentication auth) {
        return ResponseEntity.ok(ApiResponse.ok("Profile loaded.", studentService.getProfile(auth.getName())));
    }

    @PutMapping("/profile")
    public ResponseEntity<ApiResponse<ProfileDto.StudentProfileResponse>> updateProfile(
            Authentication auth,
            @Valid @RequestBody ProfileDto.UpdateStudentProfileRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Profile updated.", studentService.updateProfile(auth.getName(), request)));
    }
}
