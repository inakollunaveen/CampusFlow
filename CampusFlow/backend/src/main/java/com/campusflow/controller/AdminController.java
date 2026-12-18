package com.campusflow.controller;

import com.campusflow.dto.AdminDto;
import com.campusflow.dto.ApiResponse;
import com.campusflow.entity.ComplaintCategory;
import com.campusflow.service.AdminService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<AdminDto.DashboardSummary>> getDashboard() {
        return ResponseEntity.ok(ApiResponse.ok("Dashboard summary loaded.", adminService.getDashboardSummary()));
    }

    @GetMapping("/analytics")
    public ResponseEntity<ApiResponse<AdminDto.AnalyticsReport>> getAnalytics() {
        return ResponseEntity.ok(ApiResponse.ok("Analytics report loaded.", adminService.getAnalyticsReport()));
    }

    @GetMapping("/students")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listStudents() {
        return ResponseEntity.ok(ApiResponse.ok("Students loaded.", adminService.listStudents()));
    }

    @GetMapping("/staff")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listStaff() {
        return ResponseEntity.ok(ApiResponse.ok("Staff members loaded.", adminService.listStaff()));
    }

    @PostMapping("/staff")
    public ResponseEntity<ApiResponse<Map<String, Object>>> createStaff(@Valid @RequestBody AdminDto.CreateStaffRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Staff member created.", adminService.createStaff(request)));
    }

    @PutMapping("/users/{id}/toggle-active")
    public ResponseEntity<ApiResponse<Void>> toggleUserActive(@PathVariable Long id) {
        adminService.toggleUserActive(id);
        return ResponseEntity.ok(ApiResponse.ok("User active state updated.", null));
    }

    @PostMapping("/categories")
    public ResponseEntity<ApiResponse<ComplaintCategory>> createCategory(@Valid @RequestBody AdminDto.CategoryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Category created.", adminService.createCategory(request)));
    }

    @PutMapping("/categories/{id}")
    public ResponseEntity<ApiResponse<ComplaintCategory>> updateCategory(
            @PathVariable Long id,
            @Valid @RequestBody AdminDto.CategoryRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Category updated.", adminService.updateCategory(id, request)));
    }

    @GetMapping("/feedback")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> listFeedback() {
        return ResponseEntity.ok(ApiResponse.ok("Student feedback loaded.", adminService.listAllFeedback()));
    }
}
