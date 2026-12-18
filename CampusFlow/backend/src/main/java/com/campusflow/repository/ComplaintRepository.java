package com.campusflow.repository;

import com.campusflow.entity.Complaint;
import com.campusflow.entity.ComplaintStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface ComplaintRepository extends JpaRepository<Complaint, Long>, JpaSpecificationExecutor<Complaint> {
    Page<Complaint> findByStudentIdOrderByCreatedAtDesc(Long studentId, Pageable pageable);
    Page<Complaint> findBySubmittedByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);
    Page<Complaint> findByAssignedStaffIdOrderByCreatedAtDesc(Long staffId, Pageable pageable);
    long countByStatus(ComplaintStatus status);

    @Query("SELECT c FROM Complaint c WHERE c.category.id = :categoryId " +
           "AND LOWER(c.locationBuilding) = LOWER(:locationBuilding) " +
           "AND c.status NOT IN ('RESOLVED', 'REJECTED') " +
           "AND c.createdAt >= :since ORDER BY c.createdAt DESC")
    List<Complaint> findPotentialDuplicates(
            @Param("categoryId") Long categoryId,
            @Param("locationBuilding") String locationBuilding,
            @Param("since") LocalDateTime since
    );

    @Query("SELECT c FROM Complaint c LEFT JOIN c.student st LEFT JOIN c.assignedStaff ast " +
           "WHERE LOWER(c.targetDepartment) = LOWER(:dept) " +
           "OR (st IS NOT NULL AND LOWER(st.department) = LOWER(:dept)) " +
           "OR (ast IS NOT NULL AND LOWER(ast.department) = LOWER(:dept)) " +
           "ORDER BY c.createdAt DESC")
    Page<Complaint> findDepartmentComplaints(@Param("dept") String dept, Pageable pageable);

    @Query("SELECT c FROM Complaint c WHERE c.status NOT IN ('RESOLVED', 'REJECTED') AND c.slaDueAt < :now")
    List<Complaint> findOverdueComplaints(@Param("now") LocalDateTime now);
}
