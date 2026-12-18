package com.campusflow.repository;

import com.campusflow.entity.ComplaintAssignment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ComplaintAssignmentRepository extends JpaRepository<ComplaintAssignment, Long> {
    List<ComplaintAssignment> findByComplaintIdOrderByAssignedAtDesc(Long complaintId);
}
