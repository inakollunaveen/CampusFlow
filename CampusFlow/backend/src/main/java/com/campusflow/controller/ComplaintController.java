package com.campusflow.controller;

import com.campusflow.dto.ApiResponse;
import com.campusflow.dto.ComplaintDto;
import com.campusflow.entity.ComplaintStatus;
import com.campusflow.entity.Priority;
import com.campusflow.service.ComplaintService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/complaints")
public class ComplaintController {

    private final ComplaintService complaintService;

    public ComplaintController(ComplaintService complaintService) {
        this.complaintService = complaintService;
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('STUDENT', 'STAFF')")
    public ResponseEntity<ApiResponse<ComplaintDto.Response>> createComplaint(
            Authentication auth,
            @Valid @RequestBody ComplaintDto.CreateRequest request
    ) {
        ComplaintDto.Response created = complaintService.createComplaint(auth.getName(), request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Complaint submitted successfully.", created));
    }

    @GetMapping("/check-duplicates")
    @PreAuthorize("hasAnyRole('STUDENT', 'STAFF')")
    public ResponseEntity<ApiResponse<List<ComplaintDto.DuplicateWarningItem>>> checkDuplicates(
            @RequestParam Long categoryId,
            @RequestParam String locationBuilding
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Duplicate check completed.",
                complaintService.checkDuplicates(categoryId, locationBuilding)
        ));
    }

    @GetMapping("/my")
    @PreAuthorize("hasAnyRole('STUDENT', 'STAFF')")
    public ResponseEntity<ApiResponse<Page<ComplaintDto.Response>>> getMyComplaints(
            Authentication auth,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, 50), Sort.by(Sort.Direction.DESC, "createdAt"));
        return ResponseEntity.ok(ApiResponse.ok("Submitted complaints loaded.", complaintService.getMyComplaints(auth.getName(), pageable)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ComplaintDto.Response>> getById(@PathVariable Long id, Authentication auth) {
        return ResponseEntity.ok(ApiResponse.ok("Complaint details loaded.", complaintService.getComplaintById(id, auth.getName())));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<Page<ComplaintDto.Response>>> getAllComplaints(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) Priority priority,
            @RequestParam(required = false) ComplaintStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "DESC") Sort.Direction direction
    ) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, 50), Sort.by(direction, sortBy));
        return ResponseEntity.ok(ApiResponse.ok(
                "Complaints loaded.",
                complaintService.searchAllComplaints(query, categoryId, priority, status, fromDate, toDate, pageable)
        ));
    }

    @PutMapping("/{id}/assign")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<ComplaintDto.Response>> assignComplaint(
            @PathVariable Long id,
            Authentication auth,
            @Valid @RequestBody ComplaintDto.AssignRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Complaint assigned successfully.",
                complaintService.assignComplaint(id, auth.getName(), request)
        ));
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<ComplaintDto.Response>> updateStatus(
            @PathVariable Long id,
            Authentication auth,
            @Valid @RequestBody ComplaintDto.StatusUpdateRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Complaint status updated.",
                complaintService.updateComplaintStatus(id, auth.getName(), request)
        ));
    }

    @PutMapping("/{id}/reopen")
    @PreAuthorize("hasAnyRole('STUDENT', 'STAFF')")
    public ResponseEntity<ApiResponse<ComplaintDto.Response>> reopenComplaint(
            @PathVariable Long id,
            Authentication auth,
            @Valid @RequestBody ComplaintDto.ReopenRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Complaint reopened.",
                complaintService.reopenComplaint(id, auth.getName(), request)
        ));
    }
}
