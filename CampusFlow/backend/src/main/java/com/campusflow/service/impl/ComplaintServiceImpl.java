package com.campusflow.service.impl;

import com.campusflow.dto.ComplaintDto;
import com.campusflow.entity.*;
import com.campusflow.exception.BadRequestException;
import com.campusflow.exception.ResourceNotFoundException;
import com.campusflow.exception.UnauthorizedException;
import com.campusflow.repository.*;
import com.campusflow.service.ComplaintService;
import com.campusflow.service.NotificationService;
import com.campusflow.util.SmartPriorityEngine;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class ComplaintServiceImpl implements ComplaintService {

    private final ComplaintRepository complaintRepository;
    private final StudentRepository studentRepository;
    private final StaffRepository staffRepository;
    private final UserRepository userRepository;
    private final ComplaintCategoryRepository categoryRepository;
    private final ComplaintAssignmentRepository assignmentRepository;
    private final ComplaintHistoryRepository historyRepository;
    private final FeedbackRepository feedbackRepository;
    private final NotificationService notificationService;
    private final SmartPriorityEngine smartPriorityEngine;

    public ComplaintServiceImpl(
            ComplaintRepository complaintRepository,
            StudentRepository studentRepository,
            StaffRepository staffRepository,
            UserRepository userRepository,
            ComplaintCategoryRepository categoryRepository,
            ComplaintAssignmentRepository assignmentRepository,
            ComplaintHistoryRepository historyRepository,
            FeedbackRepository feedbackRepository,
            NotificationService notificationService,
            SmartPriorityEngine smartPriorityEngine
    ) {
        this.complaintRepository = complaintRepository;
        this.studentRepository = studentRepository;
        this.staffRepository = staffRepository;
        this.userRepository = userRepository;
        this.categoryRepository = categoryRepository;
        this.assignmentRepository = assignmentRepository;
        this.historyRepository = historyRepository;
        this.feedbackRepository = feedbackRepository;
        this.notificationService = notificationService;
        this.smartPriorityEngine = smartPriorityEngine;
    }

    @Override
    @Transactional
    public ComplaintDto.Response createComplaint(String userEmail, ComplaintDto.CreateRequest request) {
        User actor = userRepository.findByEmailIgnoreCase(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User account not found."));
        ComplaintCategory category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Complaint category not found."));

        Student student = null;
        Staff staffReporter = null;
        String reporterDept = "Campus Maintenance";
        if (actor.getRole() == Role.STUDENT) {
            student = studentRepository.findByUserEmailIgnoreCase(userEmail)
                    .orElseThrow(() -> new ResourceNotFoundException("Student profile not found."));
            reporterDept = student.getDepartment();
        } else if (actor.getRole() == Role.STAFF) {
            staffReporter = staffRepository.findByUserEmailIgnoreCase(userEmail)
                    .orElseThrow(() -> new ResourceNotFoundException("Staff profile not found."));
            reporterDept = staffReporter.getDepartment();
        } else {
            throw new UnauthorizedException("Only students and staff can submit complaints.");
        }

        Priority suggested = smartPriorityEngine.suggestPriority(category, request.getSeverityLevel());
        Priority finalPriority = request.getPriority() != null ? request.getPriority() : suggested;

        String targetDept = request.getTargetDepartment() != null && !request.getTargetDepartment().isBlank()
                ? request.getTargetDepartment().trim()
                : defaultDepartmentForCategory(category.getName(), reporterDept);

        Staff initialAssignedStaff = null;
        if (actor.getRole() == Role.STAFF && request.getAssignedStaffId() != null) {
            initialAssignedStaff = staffRepository.findById(request.getAssignedStaffId())
                    .orElseThrow(() -> new ResourceNotFoundException("Selected staff member not found."));
        }

        Complaint complaint = new Complaint();
        complaint.setTicketCode("CF-" + LocalDate.now().getYear() + "-" + (1000 + (int) (Math.random() * 9000)));
        complaint.setStudent(student);
        complaint.setSubmittedByUser(actor);
        complaint.setCategory(category);
        complaint.setTitle(request.getTitle().trim());
        complaint.setDescription(request.getDescription().trim());
        complaint.setLocationBuilding(request.getLocationBuilding().trim());
        complaint.setRoomOrArea(request.getRoomOrArea());
        complaint.setTargetDepartment(targetDept);
        complaint.setSeverityLevel(request.getSeverityLevel() != null ? request.getSeverityLevel() : SeverityLevel.MODERATE);
        complaint.setSuggestedPriority(suggested);
        complaint.setPriority(finalPriority);
        if (initialAssignedStaff != null) {
            complaint.setAssignedStaff(initialAssignedStaff);
            complaint.setAssignedAt(LocalDateTime.now());
            complaint.setStatus(ComplaintStatus.ASSIGNED);
        } else {
            complaint.setStatus(ComplaintStatus.SUBMITTED);
        }
        complaint.setAttachmentUrl(request.getAttachmentUrl());
        complaint.setSlaDueAt(LocalDateTime.now().plusHours(category.getSlaHours()));

        complaint = complaintRepository.save(complaint);
        String submitterLabel = actor.getRole() == Role.STAFF ? "staff member" : "student";
        String historyNote = initialAssignedStaff != null
                ? "Complaint submitted by " + submitterLabel + " for " + targetDept + " and assigned to " + initialAssignedStaff.getUser().getFullName() + "."
                : "Complaint submitted by " + submitterLabel + " for " + targetDept + ".";
        recordHistory(complaint, actor, null, complaint.getStatus(), historyNote);

        if (initialAssignedStaff != null) {
            ComplaintAssignment assignment = new ComplaintAssignment();
            assignment.setComplaint(complaint);
            assignment.setStaff(initialAssignedStaff);
            assignment.setAssignedBy(actor);
            assignment.setAssignmentNotes("Assigned on submission by " + actor.getFullName());
            assignmentRepository.save(assignment);

            notificationService.notifyUser(
                    initialAssignedStaff.getUser(),
                    complaint,
                    "New Ticket Assigned",
                    "Ticket " + complaint.getTicketCode() + " in " + complaint.getLocationBuilding() + " was assigned to you by " + actor.getFullName() + ".",
                    NotificationType.COMPLAINT_ASSIGNED
            );
        }

        notificationService.notifyUser(
                actor,
                complaint,
                "Complaint Submitted",
                "Your ticket " + complaint.getTicketCode() + " has been registered for " + targetDept + ".",
                NotificationType.COMPLAINT_SUBMITTED
        );
        for (User admin : userRepository.findByRole(Role.ADMIN)) {
            notificationService.notifyUser(
                    admin,
                    complaint,
                    "New Campus Complaint",
                    complaint.getTicketCode() + " (" + category.getName() + ") reported in " + complaint.getLocationBuilding(),
                    NotificationType.COMPLAINT_SUBMITTED
            );
        }
        for (Staff deptStaff : staffRepository.findAll()) {
            if (deptStaff.getUser().isActive() && !deptStaff.getUser().getId().equals(actor.getId()) &&
                    (targetDept.equalsIgnoreCase(deptStaff.getDepartment()) ||
                     reporterDept.equalsIgnoreCase(deptStaff.getDepartment()))) {
                notificationService.notifyUser(
                        deptStaff.getUser(),
                        complaint,
                        "New Department Complaint",
                        complaint.getTicketCode() + " submitted for " + targetDept + " in " + complaint.getLocationBuilding(),
                        NotificationType.COMPLAINT_SUBMITTED
                );
            }
        }
        return toDto(complaint, true);
    }

    private String defaultDepartmentForCategory(String categoryName, String fallbackDept) {
        if (categoryName == null) return fallbackDept;
        String lower = categoryName.toLowerCase();
        if (lower.contains("wi-fi") || lower.contains("computer")) return "IT Infrastructure";
        if (lower.contains("electric") || lower.contains("classroom") || lower.contains("library")) return "Facilities Engineering";
        if (lower.contains("hostel")) return "Hostel Operations";
        if (lower.contains("transport")) return "Transport & Logistics";
        if (lower.contains("water") || lower.contains("washroom")) return "Campus Maintenance";
        return fallbackDept != null && !fallbackDept.isBlank() ? fallbackDept : "Campus Maintenance";
    }

    @Override
    public List<ComplaintDto.DuplicateWarningItem> checkDuplicates(Long categoryId, String locationBuilding) {
        if (categoryId == null || locationBuilding == null || locationBuilding.isBlank()) {
            return List.of();
        }
        LocalDateTime since = LocalDateTime.now().minusDays(7);
        return complaintRepository.findPotentialDuplicates(categoryId, locationBuilding.trim(), since)
                .stream()
                .map(c -> {
                    ComplaintDto.DuplicateWarningItem item = new ComplaintDto.DuplicateWarningItem();
                    item.id = c.getId();
                    item.ticketCode = c.getTicketCode();
                    item.title = c.getTitle();
                    item.status = c.getStatus();
                    item.createdAt = c.getCreatedAt();
                    return item;
                }).toList();
    }

    @Override
    public Page<ComplaintDto.Response> getMyComplaints(String userEmail, Pageable pageable) {
        User actor = userRepository.findByEmailIgnoreCase(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        if (actor.getRole() == Role.STUDENT) {
            Student student = studentRepository.findByUserEmailIgnoreCase(userEmail)
                    .orElseThrow(() -> new ResourceNotFoundException("Student profile not found."));
            return complaintRepository.findByStudentIdOrderByCreatedAtDesc(student.getId(), pageable)
                    .map(c -> toDto(c, false));
        }
        return complaintRepository.findBySubmittedByUserIdOrderByCreatedAtDesc(actor.getId(), pageable)
                .map(c -> toDto(c, false));
    }

    private User getReporterUser(Complaint c) {
        if (c.getSubmittedByUser() != null) return c.getSubmittedByUser();
        return c.getStudent() != null ? c.getStudent().getUser() : null;
    }

    @Override
    public ComplaintDto.Response getComplaintById(Long id, String userEmail) {
        User actor = userRepository.findByEmailIgnoreCase(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        Complaint complaint = complaintRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found."));

        User reporter = getReporterUser(complaint);
        if (actor.getRole() == Role.STUDENT && (reporter == null || !reporter.getId().equals(actor.getId()))) {
            throw new UnauthorizedException("Students can only view their own complaints.");
        }
        return toDto(complaint, true);
    }

    private boolean isInStaffDepartment(Complaint c, Staff staff) {
        String dept = staff.getDepartment();
        if (dept == null || dept.isBlank()) return false;
        if (c.getTargetDepartment() != null && dept.equalsIgnoreCase(c.getTargetDepartment())) return true;
        if (c.getStudent() != null && c.getStudent().getDepartment() != null && dept.equalsIgnoreCase(c.getStudent().getDepartment())) return true;
        return c.getAssignedStaff() != null && dept.equalsIgnoreCase(c.getAssignedStaff().getDepartment());
    }

    @Override
    public Page<ComplaintDto.Response> searchAllComplaints(
            String query, Long categoryId, Priority priority, ComplaintStatus status,
            LocalDate fromDate, LocalDate toDate, Pageable pageable
    ) {
        Specification<Complaint> spec = (root, cq, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            if (query != null && !query.isBlank()) {
                String pattern = "%" + query.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("title")), pattern),
                        cb.like(cb.lower(root.get("ticketCode")), pattern),
                        cb.like(cb.lower(root.get("locationBuilding")), pattern)
                ));
            }
            if (categoryId != null) {
                predicates.add(cb.equal(root.get("category").get("id"), categoryId));
            }
            if (priority != null) {
                predicates.add(cb.equal(root.get("priority"), priority));
            }
            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (fromDate != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), fromDate.atStartOfDay()));
            }
            if (toDate != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("createdAt"), toDate.plusDays(1).atStartOfDay()));
            }
            return cb.and(predicates.toArray(new Predicate[0]));
        };
        return complaintRepository.findAll(spec, pageable).map(c -> toDto(c, false));
    }

    @Override
    @Transactional
    public ComplaintDto.Response assignComplaint(Long id, String adminEmail, ComplaintDto.AssignRequest request) {
        User admin = userRepository.findByEmailIgnoreCase(adminEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Admin not found."));
        Complaint complaint = complaintRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found."));
        Staff staff = staffRepository.findById(request.getStaffId())
                .orElseThrow(() -> new ResourceNotFoundException("Staff member not found."));

        ComplaintStatus previous = complaint.getStatus();
        complaint.setAssignedStaff(staff);
        complaint.setAssignedAt(LocalDateTime.now());
        complaint.setStatus(ComplaintStatus.ASSIGNED);
        if (request.getPriorityOverride() != null) {
            complaint.setPriority(request.getPriorityOverride());
        }
        complaint = complaintRepository.save(complaint);

        ComplaintAssignment assignment = new ComplaintAssignment();
        assignment.setComplaint(complaint);
        assignment.setStaff(staff);
        assignment.setAssignedBy(admin);
        assignment.setAssignmentNotes(request.getAssignmentNotes());
        assignmentRepository.save(assignment);

        String note = request.getAssignmentNotes() != null && !request.getAssignmentNotes().isBlank()
                ? "Assigned to " + staff.getUser().getFullName() + ". Note: " + request.getAssignmentNotes()
                : "Assigned to " + staff.getUser().getFullName() + " (" + staff.getSpecialization() + ").";
        recordHistory(complaint, admin, previous, ComplaintStatus.ASSIGNED, note);

        notificationService.notifyUser(
                staff.getUser(),
                complaint,
                "New Ticket Assigned",
                "Ticket " + complaint.getTicketCode() + " in " + complaint.getLocationBuilding() + " has been assigned to you.",
                NotificationType.COMPLAINT_ASSIGNED
        );
        User reporter = getReporterUser(complaint);
        if (reporter != null) {
            notificationService.notifyUser(
                    reporter,
                    complaint,
                    "Complaint Assigned",
                    "Your complaint " + complaint.getTicketCode() + " was assigned to " + staff.getUser().getFullName() + ".",
                    NotificationType.COMPLAINT_ASSIGNED
            );
        }

        return toDto(complaint, true);
    }

    @Override
    @Transactional
    public ComplaintDto.Response updateComplaintStatus(Long id, String actorEmail, ComplaintDto.StatusUpdateRequest request) {
        User actor = userRepository.findByEmailIgnoreCase(actorEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        Complaint complaint = complaintRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found."));

        if (actor.getRole() == Role.STAFF) {
            Staff staff = staffRepository.findByUserEmailIgnoreCase(actorEmail)
                    .orElseThrow(() -> new ResourceNotFoundException("Staff profile not found."));
            boolean canUpdate = complaint.getAssignedStaff() == null
                    || complaint.getAssignedStaff().getId().equals(staff.getId())
                    || isInStaffDepartment(complaint, staff);
            if (!canUpdate) {
                throw new UnauthorizedException("Staff can only update unassigned, department, or assigned complaints.");
            }
            if (request.getStatus() == ComplaintStatus.REJECTED) {
                throw new UnauthorizedException("Only administrators can reject complaints.");
            }
            if (complaint.getAssignedStaff() == null) {
                complaint.setAssignedStaff(staff);
                complaint.setAssignedAt(LocalDateTime.now());
            }
        } else if (actor.getRole() != Role.ADMIN) {
            throw new UnauthorizedException("Not authorized to update status.");
        }

        ComplaintStatus previous = complaint.getStatus();
        complaint.setStatus(request.getStatus());
        if (actor.getRole() == Role.ADMIN && request.getPriorityOverride() != null) {
            complaint.setPriority(request.getPriorityOverride());
        }
        if (request.getStatus() == ComplaintStatus.RESOLVED) {
            complaint.setResolvedAt(LocalDateTime.now());
            if (request.getRemarks() != null) {
                complaint.setResolutionRemarks(request.getRemarks());
            }
        }
        complaint = complaintRepository.save(complaint);
        recordHistory(complaint, actor, previous, request.getStatus(), request.getRemarks());

        NotificationType notifType = request.getStatus() == ComplaintStatus.RESOLVED
                ? NotificationType.COMPLAINT_RESOLVED
                : NotificationType.STATUS_UPDATED;
        User reporter = getReporterUser(complaint);
        if (reporter != null) {
            notificationService.notifyUser(
                    reporter,
                    complaint,
                    "Status Updated: " + request.getStatus().name().replace('_', ' '),
                    "Ticket " + complaint.getTicketCode() + " moved from " + previous + " to " + request.getStatus() + ".",
                    notifType
            );
        }
        return toDto(complaint, true);
    }

    @Override
    @Transactional
    public ComplaintDto.Response reopenComplaint(Long id, String actorEmail, ComplaintDto.ReopenRequest request) {
        Complaint complaint = complaintRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found."));
        User reporter = getReporterUser(complaint);
        if (reporter == null || !reporter.getEmail().equalsIgnoreCase(actorEmail)) {
            throw new UnauthorizedException("You can only reopen your own complaints.");
        }
        if (complaint.getStatus() != ComplaintStatus.RESOLVED) {
            throw new BadRequestException("Only resolved complaints can be reopened.");
        }

        ComplaintStatus previous = complaint.getStatus();
        complaint.setStatus(ComplaintStatus.REOPENED);
        complaint.setResolvedAt(null);
        complaint.setReopenedCount(complaint.getReopenedCount() + 1);
        complaint = complaintRepository.save(complaint);

        recordHistory(complaint, reporter, previous, ComplaintStatus.REOPENED, request.getReason());

        if (complaint.getAssignedStaff() != null) {
            notificationService.notifyUser(
                    complaint.getAssignedStaff().getUser(),
                    complaint,
                    "Complaint Reopened",
                    reporter.getFullName() + " reopened " + complaint.getTicketCode() + ": " + request.getReason(),
                    NotificationType.COMPLAINT_REOPENED
            );
        }
        for (User admin : userRepository.findByRole(Role.ADMIN)) {
            notificationService.notifyUser(
                    admin,
                    complaint,
                    "Complaint Reopened",
                    complaint.getTicketCode() + " was reopened by " + reporter.getFullName() + ".",
                    NotificationType.COMPLAINT_REOPENED
            );
        }
        return toDto(complaint, true);
    }

    @Override
    public Page<ComplaintDto.Response> getStaffAssignedComplaints(String staffEmail, Pageable pageable) {
        Staff staff = staffRepository.findByUserEmailIgnoreCase(staffEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Staff profile not found."));
        return complaintRepository.findByAssignedStaffIdOrderByCreatedAtDesc(staff.getId(), pageable)
                .map(c -> toDto(c, false));
    }

    @Override
    public Page<ComplaintDto.Response> getStaffDepartmentComplaints(String staffEmail, Pageable pageable) {
        Staff staff = staffRepository.findByUserEmailIgnoreCase(staffEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Staff profile not found."));
        return complaintRepository.findDepartmentComplaints(staff.getDepartment(), pageable)
                .map(c -> toDto(c, false));
    }

    @Override
    @Transactional
    public ComplaintDto.Response claimComplaintByStaff(Long id, String staffEmail) {
        Staff staff = staffRepository.findByUserEmailIgnoreCase(staffEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Staff profile not found."));
        Complaint complaint = complaintRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found."));
        if (!isInStaffDepartment(complaint, staff) && complaint.getAssignedStaff() != null) {
            throw new UnauthorizedException("You can only claim complaints in your department.");
        }
        ComplaintStatus previous = complaint.getStatus();
        complaint.setAssignedStaff(staff);
        complaint.setAssignedAt(LocalDateTime.now());
        if (complaint.getStatus() == ComplaintStatus.SUBMITTED || complaint.getStatus() == ComplaintStatus.UNDER_REVIEW || complaint.getStatus() == ComplaintStatus.REOPENED) {
            complaint.setStatus(ComplaintStatus.ASSIGNED);
        }
        complaint = complaintRepository.save(complaint);

        recordHistory(complaint, staff.getUser(), previous, complaint.getStatus(),
                "Claimed by " + staff.getUser().getFullName() + " (" + staff.getDepartment() + ").");
        User reporter = getReporterUser(complaint);
        if (reporter != null) {
            notificationService.notifyUser(
                    reporter,
                    complaint,
                    "Complaint Assigned",
                    complaint.getTicketCode() + " was claimed by " + staff.getUser().getFullName() + " (" + staff.getDepartment() + ").",
                    NotificationType.COMPLAINT_ASSIGNED
            );
        }
        return toDto(complaint, true);
    }

    @Override
    @Transactional
    public ComplaintDto.Response resolveComplaintByStaff(Long id, String staffEmail, ComplaintDto.ResolveRequest request) {
        Staff staff = staffRepository.findByUserEmailIgnoreCase(staffEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Staff profile not found."));
        Complaint complaint = complaintRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found."));

        boolean canResolve = complaint.getAssignedStaff() == null
                || complaint.getAssignedStaff().getId().equals(staff.getId())
                || isInStaffDepartment(complaint, staff);
        if (!canResolve) {
            throw new UnauthorizedException("You can only resolve unassigned, department, or assigned complaints.");
        }

        ComplaintStatus previous = complaint.getStatus();
        if (complaint.getAssignedStaff() == null) {
            complaint.setAssignedStaff(staff);
            complaint.setAssignedAt(LocalDateTime.now());
        }
        complaint.setStatus(ComplaintStatus.RESOLVED);
        complaint.setResolutionRemarks(request.getResolutionRemarks().trim());
        complaint.setResolutionImageUrl(request.getResolutionImageUrl());
        complaint.setResolvedAt(LocalDateTime.now());
        complaint = complaintRepository.save(complaint);

        recordHistory(complaint, staff.getUser(), previous, ComplaintStatus.RESOLVED, request.getResolutionRemarks().trim());

        User reporter = getReporterUser(complaint);
        if (reporter != null) {
            notificationService.notifyUser(
                    reporter,
                    complaint,
                    "Complaint Resolved",
                    complaint.getTicketCode() + " has been resolved by " + staff.getUser().getFullName() + ". Please submit your feedback.",
                    NotificationType.COMPLAINT_RESOLVED
            );
        }
        return toDto(complaint, true);
    }

    @Override
    @Transactional
    public ComplaintDto.Response reassignComplaintByStaff(Long id, String staffEmail, ComplaintDto.AssignRequest request) {
        Staff currentStaff = staffRepository.findByUserEmailIgnoreCase(staffEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Staff profile not found."));
        Complaint complaint = complaintRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Complaint not found."));
        boolean isAssignedToMe = complaint.getAssignedStaff() != null && complaint.getAssignedStaff().getId().equals(currentStaff.getId());
        boolean isDepartmentUnassigned = complaint.getAssignedStaff() == null && isInStaffDepartment(complaint, currentStaff);
        if (!isAssignedToMe && !isDepartmentUnassigned) {
            throw new UnauthorizedException("You can only assign complaints assigned to you or unassigned in your department.");
        }
        Staff targetStaff = staffRepository.findById(request.getStaffId())
                .orElseThrow(() -> new ResourceNotFoundException("Target staff member not found."));

        ComplaintStatus previous = complaint.getStatus();
        complaint.setAssignedStaff(targetStaff);
        complaint.setAssignedAt(LocalDateTime.now());
        complaint.setStatus(ComplaintStatus.ASSIGNED);
        complaint = complaintRepository.save(complaint);

        ComplaintAssignment assignment = new ComplaintAssignment();
        assignment.setComplaint(complaint);
        assignment.setStaff(targetStaff);
        assignment.setAssignedBy(currentStaff.getUser());
        assignment.setAssignmentNotes(request.getAssignmentNotes());
        assignmentRepository.save(assignment);

        String note = request.getAssignmentNotes() != null && !request.getAssignmentNotes().isBlank()
                ? "Reassigned by " + currentStaff.getUser().getFullName() + " to " + targetStaff.getUser().getFullName() + " (" + targetStaff.getDepartment() + "). Note: " + request.getAssignmentNotes()
                : "Reassigned by " + currentStaff.getUser().getFullName() + " to " + targetStaff.getUser().getFullName() + " (" + targetStaff.getDepartment() + ").";
        recordHistory(complaint, currentStaff.getUser(), previous, ComplaintStatus.ASSIGNED, note);

        notificationService.notifyUser(
                targetStaff.getUser(),
                complaint,
                "Complaint Transferred to You",
                complaint.getTicketCode() + " was transferred to you by " + currentStaff.getUser().getFullName() + ".",
                NotificationType.COMPLAINT_ASSIGNED
        );
        User reporter = getReporterUser(complaint);
        if (reporter != null) {
            notificationService.notifyUser(
                    reporter,
                    complaint,
                    "Specialist Updated",
                    "Your complaint " + complaint.getTicketCode() + " is now assigned to " + targetStaff.getUser().getFullName() + " (" + targetStaff.getDepartment() + ").",
                    NotificationType.COMPLAINT_ASSIGNED
            );
        }
        return toDto(complaint, true);
    }

    private void recordHistory(Complaint c, User actor, ComplaintStatus prev, ComplaintStatus next, String remarks) {
        ComplaintHistory history = new ComplaintHistory();
        history.setComplaint(c);
        history.setChangedBy(actor);
        history.setPreviousStatus(prev);
        history.setNewStatus(next);
        history.setRemarks(remarks);
        historyRepository.save(history);
    }

    private ComplaintDto.Response toDto(Complaint c, boolean includeDetails) {
        ComplaintDto.Response dto = new ComplaintDto.Response();
        dto.id = c.getId();
        dto.ticketCode = c.getTicketCode();
        dto.title = c.getTitle();
        dto.description = c.getDescription();
        dto.categoryId = c.getCategory().getId();
        dto.categoryName = c.getCategory().getName();
        User reporter = getReporterUser(c);
        if (c.getStudent() != null) {
            dto.studentId = c.getStudent().getId();
            dto.studentName = c.getStudent().getUser().getFullName();
            dto.studentRollNumber = c.getStudent().getStudentRollNumber();
            dto.studentDepartment = c.getStudent().getDepartment();
            dto.submittedByUserId = c.getStudent().getUser().getId();
            dto.submittedByName = c.getStudent().getUser().getFullName();
            dto.submittedByRole = c.getStudent().getUser().getRole().name();
        } else if (reporter != null) {
            Staff staffSubmitter = staffRepository.findByUserEmailIgnoreCase(reporter.getEmail()).orElse(null);
            dto.submittedByUserId = reporter.getId();
            dto.submittedByName = reporter.getFullName();
            dto.submittedByRole = reporter.getRole().name();
            dto.studentName = reporter.getFullName();
            dto.studentRollNumber = staffSubmitter != null ? staffSubmitter.getEmployeeCode() : reporter.getRole().name();
            dto.studentDepartment = staffSubmitter != null ? staffSubmitter.getDepartment() : "Staff Operations";
        }
        if (c.getAssignedStaff() != null) {
            dto.assignedStaffId = c.getAssignedStaff().getId();
            dto.assignedStaffName = c.getAssignedStaff().getUser().getFullName();
            dto.assignedStaffSpecialization = c.getAssignedStaff().getSpecialization();
            dto.assignedStaffDepartment = c.getAssignedStaff().getDepartment();
        }
        dto.locationBuilding = c.getLocationBuilding();
        dto.roomOrArea = c.getRoomOrArea();
        dto.targetDepartment = c.getTargetDepartment() != null
                ? c.getTargetDepartment()
                : (dto.studentDepartment != null ? dto.studentDepartment : "Campus Maintenance");
        dto.severityLevel = c.getSeverityLevel();
        dto.suggestedPriority = c.getSuggestedPriority();
        dto.priority = c.getPriority();
        dto.status = c.getStatus();
        dto.attachmentUrl = c.getAttachmentUrl();
        dto.resolutionRemarks = c.getResolutionRemarks();
        dto.resolutionImageUrl = c.getResolutionImageUrl();
        dto.slaDueAt = c.getSlaDueAt();
        dto.assignedAt = c.getAssignedAt();
        dto.resolvedAt = c.getResolvedAt();
        dto.reopenedCount = c.getReopenedCount();
        dto.createdAt = c.getCreatedAt();
        dto.updatedAt = c.getUpdatedAt();

        if (c.getResolvedAt() != null && c.getCreatedAt() != null) {
            dto.resolutionDurationMinutes = Duration.between(c.getCreatedAt(), c.getResolvedAt()).toMinutes();
        }
        boolean terminal = c.getStatus() == ComplaintStatus.RESOLVED || c.getStatus() == ComplaintStatus.REJECTED;
        dto.overdue = !terminal && c.getSlaDueAt() != null && LocalDateTime.now().isAfter(c.getSlaDueAt());

        if (includeDetails) {
            dto.history = historyRepository.findByComplaintIdOrderByCreatedAtAsc(c.getId()).stream().map(h -> {
                ComplaintDto.HistoryItem item = new ComplaintDto.HistoryItem();
                item.id = h.getId();
                item.previousStatus = h.getPreviousStatus();
                item.newStatus = h.getNewStatus();
                item.remarks = h.getRemarks();
                item.changedByName = h.getChangedBy().getFullName();
                item.changedByRole = h.getChangedBy().getRole().name();
                item.createdAt = h.getCreatedAt();
                return item;
            }).toList();
        }
        if (includeDetails || c.getStatus() == ComplaintStatus.RESOLVED) {
            feedbackRepository.findByComplaintId(c.getId()).ifPresent(f -> {
                ComplaintDto.FeedbackItem fi = new ComplaintDto.FeedbackItem();
                fi.id = f.getId();
                fi.rating = f.getRating();
                fi.comments = f.getComments();
                fi.createdAt = f.getCreatedAt();
                dto.feedback = fi;
            });
        }
        return dto;
    }
}
