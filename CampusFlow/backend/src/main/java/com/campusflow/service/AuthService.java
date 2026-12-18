package com.campusflow.service;

import com.campusflow.dto.AuthDto;

public interface AuthService {
    AuthDto.AuthResponse registerStudent(AuthDto.RegisterRequest request);
    AuthDto.AuthResponse login(AuthDto.LoginRequest request);
}
