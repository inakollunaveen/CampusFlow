package com.campusflow.service;

import com.campusflow.dto.ProfileDto;

public interface StudentService {
    ProfileDto.StudentProfileResponse getProfile(String email);
    ProfileDto.StudentProfileResponse updateProfile(String email, ProfileDto.UpdateStudentProfileRequest request);
}
