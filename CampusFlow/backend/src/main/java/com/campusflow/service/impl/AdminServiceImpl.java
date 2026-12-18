package com.campusflow.service.impl;

import com.campusflow.dto.AdminDto;
import com.campusflow.entity.*;
import com.campusflow.exception.BadRequestException;
import com.campusflow.exception.ResourceNotFoundException;
import com.campusflow.repository.*;
import com.campusflow.service.AdminService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.TextStyle;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class AdminServiceImpl implements AdminService {

    private final ComplaintRepository complaintRepository;
    private final StudentRepository studentRepository;
    private final StaffRepository staffRepository;
    private final UserRepository userRepository;
    private final ComplaintCategoryRepository categoryRepository;
    private final FeedbackRepository feedbackRepository;
    private final PasswordEncoder passwordEncoder;

    public AdminServiceImpl(
            ComplaintRepository complaintRepository,
            StudentRepository studentRepository,
            StaffRepository staffRepository,
            UserRepository userRepository,
            ComplaintCategoryRepository categoryRepository,
            FeedbackRepository feedbackRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.complaintRepository = complaintRepository;
        this.studentRepository = studentRepository;
        this.staffRepository = staffRepository;
        this.userRepository = userRepository;
        this.categoryRepository = categoryRepository;
        this.feedbackRepository = feedbackRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public AdminDto.DashboardSummary getDashboardSummary() {
        List<Complaint> all = complaintRepository.findAll();
        AdminDto.DashboardSummary summary = new AdminDto.DashboardSummary();
        summary.totalComplaints = all.size();
        summary.pendingComplaints = all.stream().filter(c ->
                c.getStatus() == ComplaintStatus.SUBMITTED ||
                c.getStatus() == ComplaintStatus.UNDER_REVIEW ||
                c.getStatus() == ComplaintStatus.REOPENED).count();
        summary.inProgressComplaints = all.stream().filter(c ->
                c.getStatus() == ComplaintStatus.ASSIGNED ||
                c.getStatus() == ComplaintStatus.IN_PROGRESS).count();
        summary.resolvedComplaints = all.stream().filter(c -> c.getStatus() == ComplaintStatus.RESOLVED).count();
        summary.rejectedComplaints = all.stream().filter(c -> c.getStatus() == ComplaintStatus.REJECTED).count();
        summary.overdueComplaints = complaintRepository.findOverdueComplaints(LocalDateTime.now()).size();
        summary.averageResolutionHours = computeAverageResolutionHours(all);
        return summary;
    }

    @Override
    public AdminDto.AnalyticsReport getAnalyticsReport() {
        List<Complaint> all = complaintRepository.findAll();
        AdminDto.AnalyticsReport report = new AdminDto.AnalyticsReport();

        report.byCategory = all.stream()
                .collect(Collectors.groupingBy(c -> c.getCategory().getName(), Collectors.counting()))
                .entrySet().stream()
                .map(e -> Map.<String, Object>of("name", e.getKey(), "count", e.getValue()))
                .toList();

        report.byStatus = Arrays.stream(ComplaintStatus.values())
                .map(status -> Map.<String, Object>of(
                        "status", status.name(),
                        "count", all.stream().filter(c -> c.getStatus() == status).count()
                )).toList();

        Map<String, Long> monthCounts = new LinkedHashMap<>();
        for (Complaint c : all) {
            if (c.getCreatedAt() != null) {
                String label = c.getCreatedAt().getMonth().getDisplayName(TextStyle.SHORT, Locale.ENGLISH)
                        + " " + c.getCreatedAt().getYear();
                monthCounts.merge(label, 1L, Long::sum);
            }
        }
        report.monthlyTrend = monthCounts.entrySet().stream()
                .map(e -> Map.<String, Object>of("month", e.getKey(), "complaints", e.getValue()))
                .toList();

        report.staffPerformance = staffRepository.findAll().stream().map(st -> {
            List<Complaint> assigned = all.stream()
                    .filter(c -> c.getAssignedStaff() != null && c.getAssignedStaff().getId().equals(st.getId()))
                    .toList();
            long resolved = assigned.stream().filter(c -> c.getStatus() == ComplaintStatus.RESOLVED).count();
            double avgHours = computeAverageResolutionHours(assigned);
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("staffId", st.getId());
            row.put("name", st.getUser().getFullName());
            row.put("specialization", st.getSpecialization());
            row.put("assignedCount", assigned.size());
            row.put("resolvedCount", resolved);
            row.put("avgResolutionHours", avgHours);
            return row;
        }).toList();

        report.averageResolutionHours = computeAverageResolutionHours(all);
        long resolvedTotal = all.stream().filter(c -> c.getStatus() == ComplaintStatus.RESOLVED && c.getResolvedAt() != null).count();
        long resolvedWithinSla = all.stream().filter(c ->
                c.getStatus() == ComplaintStatus.RESOLVED &&
                c.getResolvedAt() != null &&
                !c.getResolvedAt().isAfter(c.getSlaDueAt())).count();
        report.slaComplianceRate = resolvedTotal == 0 ? 100.0 : Math.round((resolvedWithinSla * 1000.0) / resolvedTotal) / 10.0;
        return report;
    }

    @Override
    public List<Map<String, Object>> listStudents() {
        return studentRepository.findAll().stream().map(s -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", s.getId());
            m.put("userId", s.getUser().getId());
            m.put("fullName", s.getUser().getFullName());
            m.put("email", s.getUser().getEmail());
            m.put("phone", s.getUser().getPhone());
            m.put("studentRollNumber", s.getStudentRollNumber());
            m.put("department", s.getDepartment());
            m.put("academicYear", s.getAcademicYear());
            m.put("hostelBlock", s.getHostelBlock());
            m.put("active", s.getUser().isActive());
            return m;
        }).toList();
    }

    @Override
    public List<Map<String, Object>> listStaff() {
        return staffRepository.findAll().stream().map(st -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", st.getId());
            m.put("userId", st.getUser().getId());
            m.put("fullName", st.getUser().getFullName());
            m.put("email", st.getUser().getEmail());
            m.put("phone", st.getUser().getPhone());
            m.put("employeeCode", st.getEmployeeCode());
            m.put("specialization", st.getSpecialization());
            m.put("department", st.getDepartment());
            m.put("availabilityStatus", st.getAvailabilityStatus());
            m.put("active", st.getUser().isActive());
            return m;
        }).toList();
    }

    @Override
    @Transactional
    public Map<String, Object> createStaff(AdminDto.CreateStaffRequest request) {
        if (userRepository.existsByEmailIgnoreCase(request.getEmail())) {
            throw new BadRequestException("Email already registered.");
        }
        if (staffRepository.existsByEmployeeCodeIgnoreCase(request.getEmployeeCode())) {
            throw new BadRequestException("Employee code already exists.");
        }

        User user = new User();
        user.setFullName(request.getFullName().trim());
        user.setEmail(request.getEmail().trim().toLowerCase());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setPhone(request.getPhone());
        user.setRole(Role.STAFF);
        user.setActive(true);
        user = userRepository.save(user);

        Staff staff = new Staff();
        staff.setUser(user);
        staff.setEmployeeCode(request.getEmployeeCode().trim().toUpperCase());
        staff.setSpecialization(request.getSpecialization().trim());
        staff.setDepartment(request.getDepartment().trim());
        staff.setAvailabilityStatus(request.getAvailabilityStatus());
        staff = staffRepository.save(staff);

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("id", staff.getId());
        m.put("userId", user.getId());
        m.put("fullName", user.getFullName());
        m.put("email", user.getEmail());
        m.put("employeeCode", staff.getEmployeeCode());
        m.put("specialization", staff.getSpecialization());
        return m;
    }

    @Override
    @Transactional
    public void toggleUserActive(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        user.setActive(!user.isActive());
        userRepository.save(user);
    }

    @Override
    @Transactional
    public ComplaintCategory createCategory(AdminDto.CategoryRequest request) {
        if (categoryRepository.existsByNameIgnoreCase(request.getName())) {
            throw new BadRequestException("Category already exists.");
        }
        ComplaintCategory cat = new ComplaintCategory();
        cat.setName(request.getName().trim());
        cat.setDescription(request.getDescription());
        cat.setDefaultPriority(request.getDefaultPriority());
        cat.setSlaHours(request.getSlaHours());
        cat.setActive(request.isActive());
        return categoryRepository.save(cat);
    }

    @Override
    @Transactional
    public ComplaintCategory updateCategory(Long id, AdminDto.CategoryRequest request) {
        ComplaintCategory cat = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found."));
        cat.setName(request.getName().trim());
        cat.setDescription(request.getDescription());
        cat.setDefaultPriority(request.getDefaultPriority());
        cat.setSlaHours(request.getSlaHours());
        cat.setActive(request.isActive());
        return categoryRepository.save(cat);
    }

    @Override
    public List<Map<String, Object>> listAllFeedback() {
        return feedbackRepository.findAll().stream().map(f -> {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", f.getId());
            m.put("complaintId", f.getComplaint().getId());
            m.put("ticketCode", f.getComplaint().getTicketCode());
            m.put("complaintTitle", f.getComplaint().getTitle());
            String reporterName = f.getStudent() != null
                    ? f.getStudent().getUser().getFullName()
                    : (f.getSubmittedByUser() != null ? f.getSubmittedByUser().getFullName() : "Campus Member");
            m.put("studentName", reporterName);
            m.put("rating", f.getRating());
            m.put("comments", f.getComments());
            m.put("createdAt", f.getCreatedAt());
            return m;
        }).toList();
    }

    private double computeAverageResolutionHours(List<Complaint> complaints) {
        List<Long> minutes = complaints.stream()
                .filter(c -> c.getResolvedAt() != null && c.getCreatedAt() != null)
                .map(c -> Duration.between(c.getCreatedAt(), c.getResolvedAt()).toMinutes())
                .toList();
        if (minutes.isEmpty()) return 0.0;
        double avgMins = minutes.stream().mapToLong(Long::longValue).average().orElse(0.0);
        return Math.round((avgMins / 60.0) * 10.0) / 10.0;
    }
}
