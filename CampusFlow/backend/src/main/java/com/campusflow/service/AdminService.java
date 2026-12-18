package com.campusflow.service;

import com.campusflow.dto.AdminDto;
import com.campusflow.entity.ComplaintCategory;

import java.util.List;
import java.util.Map;

public interface AdminService {
    AdminDto.DashboardSummary getDashboardSummary();
    AdminDto.AnalyticsReport getAnalyticsReport();
    List<Map<String, Object>> listStudents();
    List<Map<String, Object>> listStaff();
    Map<String, Object> createStaff(AdminDto.CreateStaffRequest request);
    void toggleUserActive(Long userId);
    ComplaintCategory createCategory(AdminDto.CategoryRequest request);
    ComplaintCategory updateCategory(Long id, AdminDto.CategoryRequest request);
    List<Map<String, Object>> listAllFeedback();
}
