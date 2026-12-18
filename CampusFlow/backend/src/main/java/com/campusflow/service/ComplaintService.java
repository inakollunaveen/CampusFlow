package com.campusflow.service;

import com.campusflow.dto.ComplaintDto;
import com.campusflow.entity.ComplaintStatus;
import com.campusflow.entity.Priority;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDate;
import java.util.List;

public interface ComplaintService {
    ComplaintDto.Response createComplaint(String userEmail, ComplaintDto.CreateRequest request);
    List<ComplaintDto.DuplicateWarningItem> checkDuplicates(Long categoryId, String locationBuilding);
    Page<ComplaintDto.Response> getMyComplaints(String userEmail, Pageable pageable);
    ComplaintDto.Response getComplaintById(Long id, String userEmail);
    Page<ComplaintDto.Response> searchAllComplaints(
            String query, Long categoryId, Priority priority, ComplaintStatus status,
            LocalDate fromDate, LocalDate toDate, Pageable pageable
    );
    ComplaintDto.Response assignComplaint(Long id, String adminEmail, ComplaintDto.AssignRequest request);
    ComplaintDto.Response updateComplaintStatus(Long id, String actorEmail, ComplaintDto.StatusUpdateRequest request);
    ComplaintDto.Response reopenComplaint(Long id, String studentEmail, ComplaintDto.ReopenRequest request);
    Page<ComplaintDto.Response> getStaffAssignedComplaints(String staffEmail, Pageable pageable);
    Page<ComplaintDto.Response> getStaffDepartmentComplaints(String staffEmail, Pageable pageable);
    ComplaintDto.Response claimComplaintByStaff(Long id, String staffEmail);
    ComplaintDto.Response resolveComplaintByStaff(Long id, String staffEmail, ComplaintDto.ResolveRequest request);
    ComplaintDto.Response reassignComplaintByStaff(Long id, String staffEmail, ComplaintDto.AssignRequest request);
}
