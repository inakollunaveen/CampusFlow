package com.campusflow.service.impl;

import com.campusflow.dto.ProfileDto;
import com.campusflow.entity.Student;
import com.campusflow.entity.User;
import com.campusflow.exception.ResourceNotFoundException;
import com.campusflow.repository.StudentRepository;
import com.campusflow.repository.UserRepository;
import com.campusflow.service.StudentService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class StudentServiceImpl implements StudentService {

    private final StudentRepository studentRepository;
    private final UserRepository userRepository;

    public StudentServiceImpl(StudentRepository studentRepository, UserRepository userRepository) {
        this.studentRepository = studentRepository;
        this.userRepository = userRepository;
    }

    @Override
    public ProfileDto.StudentProfileResponse getProfile(String email) {
        Student s = studentRepository.findByUserEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found."));
        return toResponse(s);
    }

    @Override
    @Transactional
    public ProfileDto.StudentProfileResponse updateProfile(String email, ProfileDto.UpdateStudentProfileRequest request) {
        Student s = studentRepository.findByUserEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("Student profile not found."));
        User u = s.getUser();
        u.setFullName(request.getFullName().trim());
        u.setPhone(request.getPhone());
        userRepository.save(u);

        s.setDepartment(request.getDepartment().trim());
        s.setAcademicYear(request.getAcademicYear());
        s.setHostelBlock(request.getHostelBlock());
        s.setRoomNumber(request.getRoomNumber());
        return toResponse(studentRepository.save(s));
    }

    private ProfileDto.StudentProfileResponse toResponse(Student s) {
        ProfileDto.StudentProfileResponse res = new ProfileDto.StudentProfileResponse();
        res.id = s.getId();
        res.userId = s.getUser().getId();
        res.fullName = s.getUser().getFullName();
        res.email = s.getUser().getEmail();
        res.phone = s.getUser().getPhone();
        res.studentRollNumber = s.getStudentRollNumber();
        res.department = s.getDepartment();
        res.academicYear = s.getAcademicYear();
        res.hostelBlock = s.getHostelBlock();
        res.roomNumber = s.getRoomNumber();
        return res;
    }
}
