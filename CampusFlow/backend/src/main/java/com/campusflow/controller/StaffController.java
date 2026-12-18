package com.campusflow.controller;

import com.campusflow.dto.ApiResponse;
import com.campusflow.dto.ComplaintDto;
import com.campusflow.entity.Staff;
import com.campusflow.exception.ResourceNotFoundException;
import com.campusflow.repository.StaffRepository;
import com.campusflow.service.ComplaintService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/staff")
@PreAuthorize("hasRole('STAFF')")
public class StaffController {

    private final ComplaintService complaintService;
    private final StaffRepository staffRepository;

    public StaffController(ComplaintService complaintService, StaffRepository staffRepository) {
        this.complaintService = complaintService;
        this.staffRepository = staffRepository;
    }

    @GetMapping("/assigned-complaints")
    public ResponseEntity<ApiResponse<Page<ComplaintDto.Response>>> getAssignedComplaints(
            Authentication auth,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, 50), Sort.by(Sort.Direction.DESC, "createdAt"));
        return ResponseEntity.ok(ApiResponse.ok(
                "Assigned complaints loaded.",
                complaintService.getStaffAssignedComplaints(auth.getName(), pageable)
        ));
    }

    @GetMapping("/department-complaints")
    public ResponseEntity<ApiResponse<Page<ComplaintDto.Response>>> getDepartmentComplaints(
            Authentication auth,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, 50), Sort.by(Sort.Direction.DESC, "createdAt"));
        return ResponseEntity.ok(ApiResponse.ok(
                "Department complaints loaded.",
                complaintService.getStaffDepartmentComplaints(auth.getName(), pageable)
        ));
    }

    @PutMapping("/complaints/{id}/claim")
    public ResponseEntity<ApiResponse<ComplaintDto.Response>> claimComplaint(
            @PathVariable Long id,
            Authentication auth
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Complaint claimed and assigned to you.",
                complaintService.claimComplaintByStaff(id, auth.getName())
        ));
    }

    @PutMapping("/complaints/{id}/resolve")
    public ResponseEntity<ApiResponse<ComplaintDto.Response>> resolveComplaint(
            @PathVariable Long id,
            Authentication auth,
            @Valid @RequestBody ComplaintDto.ResolveRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Complaint resolved successfully.",
                complaintService.resolveComplaintByStaff(id, auth.getName(), request)
        ));
    }

    @GetMapping("/directory")
    public ResponseEntity<ApiResponse<java.util.List<Map<String, Object>>>> getStaffDirectory() {
        var list = staffRepository.findAll().stream()
                .filter(st -> st.getUser().isActive())
                .map(st -> Map.<String, Object>of(
                        "id", st.getId(),
                        "userId", st.getUser().getId(),
                        "fullName", st.getUser().getFullName(),
                        "email", st.getUser().getEmail(),
                        "employeeCode", st.getEmployeeCode(),
                        "specialization", st.getSpecialization(),
                        "department", st.getDepartment(),
                        "availabilityStatus", st.getAvailabilityStatus(),
                        "active", st.getUser().isActive()
                )).toList();
        return ResponseEntity.ok(ApiResponse.ok("Staff directory loaded.", list));
    }

    @PutMapping("/complaints/{id}/reassign")
    public ResponseEntity<ApiResponse<ComplaintDto.Response>> reassignComplaint(
            @PathVariable Long id,
            Authentication auth,
            @Valid @RequestBody ComplaintDto.AssignRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Complaint reassigned successfully.",
                complaintService.reassignComplaintByStaff(id, auth.getName(), request)
        ));
    }

    @GetMapping("/profile")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getStaffProfile(Authentication auth) {
        Staff st = staffRepository.findByUserEmailIgnoreCase(auth.getName())
                .orElseThrow(() -> new ResourceNotFoundException("Staff profile not found."));
        return ResponseEntity.ok(ApiResponse.ok("Staff profile loaded.", Map.of(
                "id", st.getId(),
                "fullName", st.getUser().getFullName(),
                "email", st.getUser().getEmail(),
                "phone", st.getUser().getPhone() != null ? st.getUser().getPhone() : "",
                "employeeCode", st.getEmployeeCode(),
                "specialization", st.getSpecialization(),
                "department", st.getDepartment(),
                "availabilityStatus", st.getAvailabilityStatus()
        )));
    }
}
