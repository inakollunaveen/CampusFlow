-- =============================================================================
-- CampusFlow – Smart Campus Issue & Complaint Management System
-- MySQL 8 Relational Database Schema & Seed Data
-- =============================================================================

CREATE DATABASE IF NOT EXISTS campusflow_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE campusflow_db;

-- Drop tables in reverse dependency order for clean re-initialization
DROP TABLE IF EXISTS feedback;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS complaint_history;
DROP TABLE IF EXISTS complaint_assignments;
DROP TABLE IF EXISTS complaints;
DROP TABLE IF EXISTS complaint_categories;
DROP TABLE IF EXISTS staff;
DROP TABLE IF EXISTS students;
DROP TABLE IF EXISTS users;

-- -----------------------------------------------------------------------------
-- 1. users (Core authentication and role identity table)
-- -----------------------------------------------------------------------------
CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone VARCHAR(25),
    role ENUM('STUDENT', 'ADMIN', 'STAFF') NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_role (role),
    INDEX idx_users_active (is_active)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 2. students (Student academic & hostel profile linked 1:1 to users)
-- -----------------------------------------------------------------------------
CREATE TABLE students (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    student_roll_number VARCHAR(40) NOT NULL UNIQUE,
    department VARCHAR(100) NOT NULL,
    academic_year INT NOT NULL,
    hostel_block VARCHAR(80),
    room_number VARCHAR(30),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_students_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT chk_students_year CHECK (academic_year BETWEEN 1 AND 6),
    INDEX idx_students_department (department)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 3. staff (Maintenance staff specialization linked 1:1 to users)
-- -----------------------------------------------------------------------------
CREATE TABLE staff (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    employee_code VARCHAR(40) NOT NULL UNIQUE,
    specialization VARCHAR(100) NOT NULL,
    department VARCHAR(100) NOT NULL,
    availability_status ENUM('AVAILABLE', 'BUSY', 'ON_LEAVE') NOT NULL DEFAULT 'AVAILABLE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_staff_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_staff_specialization (specialization),
    INDEX idx_staff_availability (availability_status)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 4. complaint_categories (Categories with SLA targets & default priority)
-- -----------------------------------------------------------------------------
CREATE TABLE complaint_categories (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(255),
    default_priority ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL') NOT NULL DEFAULT 'MEDIUM',
    sla_hours INT NOT NULL DEFAULT 48,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT chk_category_sla CHECK (sla_hours > 0)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 5. complaints (Core issue records with SLA timestamps & smart priority)
-- -----------------------------------------------------------------------------
CREATE TABLE complaints (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ticket_code VARCHAR(30) NOT NULL UNIQUE,
    student_id BIGINT NULL,
    submitted_by_user_id BIGINT NULL,
    category_id BIGINT NOT NULL,
    assigned_staff_id BIGINT NULL,
    title VARCHAR(180) NOT NULL,
    description TEXT NOT NULL,
    location_building VARCHAR(120) NOT NULL,
    room_or_area VARCHAR(80),
    target_department VARCHAR(100),
    severity_level ENUM('MINOR', 'MODERATE', 'MAJOR', 'EMERGENCY') NOT NULL DEFAULT 'MODERATE',
    suggested_priority ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL') NOT NULL DEFAULT 'MEDIUM',
    priority ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL') NOT NULL DEFAULT 'MEDIUM',
    status ENUM('SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'REJECTED', 'REOPENED') NOT NULL DEFAULT 'SUBMITTED',
    attachment_url VARCHAR(500),
    resolution_remarks TEXT,
    resolution_image_url VARCHAR(500),
    sla_due_at TIMESTAMP NOT NULL,
    assigned_at TIMESTAMP NULL,
    resolved_at TIMESTAMP NULL,
    reopened_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_complaints_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE RESTRICT,
    CONSTRAINT fk_complaints_submitted_by_user FOREIGN KEY (submitted_by_user_id) REFERENCES users(id) ON DELETE SET NULL,
    CONSTRAINT fk_complaints_category FOREIGN KEY (category_id) REFERENCES complaint_categories(id) ON DELETE RESTRICT,
    CONSTRAINT fk_complaints_staff FOREIGN KEY (assigned_staff_id) REFERENCES staff(id) ON DELETE SET NULL,
    INDEX idx_complaints_status (status),
    INDEX idx_complaints_priority (priority),
    INDEX idx_complaints_category (category_id),
    INDEX idx_complaints_target_dept (target_department),
    INDEX idx_complaints_student (student_id),
    INDEX idx_complaints_submitted_by (submitted_by_user_id),
    INDEX idx_complaints_staff (assigned_staff_id),
    INDEX idx_complaints_created (created_at),
    INDEX idx_complaints_dup_check (category_id, location_building, created_at)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 6. complaint_assignments (Audit log of staff assignments)
-- -----------------------------------------------------------------------------
CREATE TABLE complaint_assignments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    complaint_id BIGINT NOT NULL,
    staff_id BIGINT NOT NULL,
    assigned_by_user_id BIGINT NOT NULL,
    assignment_notes VARCHAR(500),
    assigned_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_assignments_complaint FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
    CONSTRAINT fk_assignments_staff FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE RESTRICT,
    CONSTRAINT fk_assignments_admin FOREIGN KEY (assigned_by_user_id) REFERENCES users(id) ON DELETE RESTRICT,
    INDEX idx_assignments_complaint (complaint_id),
    INDEX idx_assignments_staff (staff_id)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 7. complaint_history (Immutable status transition timeline)
-- -----------------------------------------------------------------------------
CREATE TABLE complaint_history (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    complaint_id BIGINT NOT NULL,
    changed_by_user_id BIGINT NOT NULL,
    previous_status ENUM('SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'REJECTED', 'REOPENED') NULL,
    new_status ENUM('SUBMITTED', 'UNDER_REVIEW', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'REJECTED', 'REOPENED') NOT NULL,
    remarks VARCHAR(500),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_history_complaint FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
    CONSTRAINT fk_history_user FOREIGN KEY (changed_by_user_id) REFERENCES users(id) ON DELETE RESTRICT,
    INDEX idx_history_complaint (complaint_id)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 8. notifications (In-app notification feed per user)
-- -----------------------------------------------------------------------------
CREATE TABLE notifications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    complaint_id BIGINT NULL,
    title VARCHAR(160) NOT NULL,
    message VARCHAR(500) NOT NULL,
    event_type ENUM('COMPLAINT_SUBMITTED', 'COMPLAINT_ASSIGNED', 'STATUS_UPDATED', 'COMPLAINT_RESOLVED', 'COMPLAINT_REOPENED') NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_notifications_complaint FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
    INDEX idx_notifications_user_read (user_id, is_read),
    INDEX idx_notifications_created (created_at)
) ENGINE=InnoDB;

-- -----------------------------------------------------------------------------
-- 9. feedback (Post-resolution rating & comment from student)
-- -----------------------------------------------------------------------------
CREATE TABLE feedback (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    complaint_id BIGINT NOT NULL UNIQUE,
    student_id BIGINT NULL,
    submitted_by_user_id BIGINT NULL,
    rating INT NOT NULL,
    comments VARCHAR(1000),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_feedback_complaint FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
    CONSTRAINT fk_feedback_student FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
    CONSTRAINT fk_feedback_submitted_by_user FOREIGN KEY (submitted_by_user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT chk_feedback_rating CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB;

-- =============================================================================
-- Seed Data (Demo Accounts Password: Password@123 hashed with BCrypt $2a$10$)
-- Note: Spring Boot DataSeeder also ensures sample users have valid BCrypt hashes.
-- =============================================================================

INSERT INTO users (id, full_name, email, password_hash, phone, role, is_active) VALUES
(1, 'Dr. Elena Vance', 'admin@campusflow.edu', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '+1-555-0101', 'ADMIN', TRUE),
(2, 'Aarav Sharma', 'student@campusflow.edu', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '+1-555-0102', 'STUDENT', TRUE),
(3, 'Maya Lin', 'maya.lin@campusflow.edu', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '+1-555-0103', 'STUDENT', TRUE),
(4, 'Marcus Reid', 'staff@campusflow.edu', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '+1-555-0104', 'STAFF', TRUE),
(5, 'Priya Nair', 'priya.staff@campusflow.edu', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '+1-555-0105', 'STAFF', TRUE),
(6, 'David Kowalski', 'david.staff@campusflow.edu', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', '+1-555-0106', 'STAFF', TRUE);

INSERT INTO students (id, user_id, student_roll_number, department, academic_year, hostel_block, room_number) VALUES
(1, 2, 'CS2024018', 'Computer Science & Engineering', 3, 'North Residence Hall B', 'B-304'),
(2, 3, 'EE2023042', 'Electrical Engineering', 4, 'West Residence Hall A', 'A-212');

INSERT INTO staff (id, user_id, employee_code, specialization, department, availability_status) VALUES
(1, 4, 'EMP-IT-101', 'Network & Lab Systems', 'IT Infrastructure', 'AVAILABLE'),
(2, 5, 'EMP-EL-104', 'Electrical & HVAC', 'Facilities Engineering', 'AVAILABLE'),
(3, 6, 'EMP-PL-109', 'Plumbing & Civil Maintenance', 'Campus Maintenance', 'BUSY');

INSERT INTO complaint_categories (id, name, description, default_priority, sla_hours, is_active) VALUES
(1, 'Classroom Maintenance', 'Projectors, seating, whiteboards, doors, and acoustic panels', 'MEDIUM', 48, TRUE),
(2, 'Wi-Fi Connectivity', 'Campus wireless access points, dead zones, and authentication drops', 'HIGH', 12, TRUE),
(3, 'Computer Laboratory', 'Workstation hardware, lab software licenses, and peripherals', 'HIGH', 24, TRUE),
(4, 'Electricity & Power', 'Power outages, tripped breakers, lighting circuits, and backup UPS', 'CRITICAL', 6, TRUE),
(5, 'Water Supply', 'Drinking water dispensers, pipe leaks, and pressure issues', 'CRITICAL', 8, TRUE),
(6, 'Hostel Maintenance', 'Dormitory furniture, locks, laundry machines, and corridor fixtures', 'MEDIUM', 36, TRUE),
(7, 'Library Facilities', 'Reading room climate, study carrels, and digital catalog terminals', 'LOW', 72, TRUE),
(8, 'Washroom Cleanliness', 'Sanitation, supplies replenishment, and drainage maintenance', 'HIGH', 12, TRUE),
(9, 'Campus Transportation', 'Shuttle schedule disruptions, bus AC, and stop signage', 'MEDIUM', 24, TRUE),
(10, 'Other Campus Issues', 'General campus grounds, pathways, and miscellaneous requests', 'LOW', 72, TRUE);

INSERT INTO complaints (
    id, ticket_code, student_id, category_id, assigned_staff_id, title, description,
    location_building, room_or_area, target_department, severity_level, suggested_priority, priority,
    status, sla_due_at, assigned_at, resolved_at, reopened_count, created_at
) VALUES
(1, 'CF-2026-1001', 1, 2, 1, 'Packet loss and frequent drops on 3rd floor Wi-Fi',
 'Eduroam access point AP-CS-302 drops connections every 10 minutes during lectures.',
 'Academic Block A', 'Room 302', 'IT Infrastructure', 'MAJOR', 'HIGH', 'HIGH', 'IN_PROGRESS',
 DATE_ADD(NOW(), INTERVAL 6 HOUR), DATE_SUB(NOW(), INTERVAL 4 HOUR), NULL, 0, DATE_SUB(NOW(), INTERVAL 6 HOUR)),

(2, 'CF-2026-1002', 2, 4, 2, 'Breaker tripping in High-Voltage Lab B',
 'Main lighting and bench outlets on the east row trip whenever two oscilloscopes run concurrently.',
 'Engineering Annex', 'Lab 104', 'Facilities Engineering', 'EMERGENCY', 'CRITICAL', 'CRITICAL', 'ASSIGNED',
 DATE_SUB(NOW(), INTERVAL 2 HOUR), DATE_SUB(NOW(), INTERVAL 5 HOUR), NULL, 0, DATE_SUB(NOW(), INTERVAL 9 HOUR)),

(3, 'CF-2026-1003', 1, 3, 1, 'Six workstations unable to mount network home drives',
 'Terminals 12 through 17 in Systems Lab 2 fail with NFS timeout after login.',
 'Innovation Center', 'Systems Lab 2', 'IT Infrastructure', 'MODERATE', 'HIGH', 'HIGH', 'RESOLVED',
 DATE_ADD(NOW(), INTERVAL 12 HOUR), DATE_SUB(NOW(), INTERVAL 22 HOUR), DATE_SUB(NOW(), INTERVAL 14 HOUR), 0, DATE_SUB(NOW(), INTERVAL 26 HOUR)),

(4, 'CF-2026-1004', 2, 5, 3, 'Low water pressure on 2nd floor water cooler',
 'Water dispenser near the West Hall stairwell dispenses at a trickle since yesterday evening.',
 'West Residence Hall A', '2nd Floor Corridor', 'Campus Maintenance', 'MAJOR', 'CRITICAL', 'HIGH', 'SUBMITTED',
 DATE_ADD(NOW(), INTERVAL 5 HOUR), NULL, NULL, 0, DATE_SUB(NOW(), INTERVAL 3 HOUR)),

(5, 'CF-2026-1005', 1, 1, NULL, 'Ceiling projector HDMI input flickering in Lecture Hall 4',
 'HDMI cable at podium loses signal intermittently during slide transitions.',
 'Academic Block B', 'Lecture Hall 4', 'Facilities Engineering', 'MODERATE', 'MEDIUM', 'MEDIUM', 'UNDER_REVIEW',
 DATE_ADD(NOW(), INTERVAL 36 HOUR), NULL, NULL, 0, DATE_SUB(NOW(), INTERVAL 12 HOUR)),

(6, 'CF-2026-1006', 1, 8, 3, 'Blocked sink drain in North Hall washroom',
 'Left basin in ground floor washroom drains very slowly.',
 'North Residence Hall B', 'Ground Floor West', 'Campus Maintenance', 'MODERATE', 'HIGH', 'HIGH', 'RESOLVED',
 DATE_SUB(NOW(), INTERVAL 40 HOUR), DATE_SUB(NOW(), INTERVAL 50 HOUR), DATE_SUB(NOW(), INTERVAL 44 HOUR), 0, DATE_SUB(NOW(), INTERVAL 54 HOUR));

INSERT INTO complaint_assignments (complaint_id, staff_id, assigned_by_user_id, assignment_notes, assigned_at) VALUES
(1, 1, 1, 'Check AP-CS-302 PoE switch port and channel interference.', DATE_SUB(NOW(), INTERVAL 4 HOUR)),
(2, 2, 1, 'Urgent electrical safety inspection required.', DATE_SUB(NOW(), INTERVAL 5 HOUR)),
(3, 1, 1, 'Verify VLAN 40 NFS route on Lab 2 switch.', DATE_SUB(NOW(), INTERVAL 22 HOUR)),
(6, 3, 1, 'Clear P-trap and sanitize basin.', DATE_SUB(NOW(), INTERVAL 50 HOUR));

INSERT INTO complaint_history (complaint_id, changed_by_user_id, previous_status, new_status, remarks, created_at) VALUES
(1, 2, NULL, 'SUBMITTED', 'Complaint submitted by student.', DATE_SUB(NOW(), INTERVAL 6 HOUR)),
(1, 1, 'SUBMITTED', 'ASSIGNED', 'Assigned to Marcus Reid (IT Infrastructure).', DATE_SUB(NOW(), INTERVAL 4 HOUR)),
(1, 4, 'ASSIGNED', 'IN_PROGRESS', 'Inspecting ceiling access point logs and switch diagnostics.', DATE_SUB(NOW(), INTERVAL 2 HOUR)),
(2, 3, NULL, 'SUBMITTED', 'Complaint submitted by student.', DATE_SUB(NOW(), INTERVAL 9 HOUR)),
(2, 1, 'SUBMITTED', 'ASSIGNED', 'Escalated to Priya Nair for immediate breaker check.', DATE_SUB(NOW(), INTERVAL 5 HOUR)),
(3, 2, NULL, 'SUBMITTED', 'Complaint submitted by student.', DATE_SUB(NOW(), INTERVAL 26 HOUR)),
(3, 1, 'SUBMITTED', 'ASSIGNED', 'Assigned to Marcus Reid.', DATE_SUB(NOW(), INTERVAL 22 HOUR)),
(3, 4, 'ASSIGNED', 'IN_PROGRESS', 'Updating NIC firmware and NFS mount flags.', DATE_SUB(NOW(), INTERVAL 18 HOUR)),
(3, 4, 'IN_PROGRESS', 'RESOLVED', 'Restored VLAN routing and verified all 6 workstations mount cleanly.', DATE_SUB(NOW(), INTERVAL 14 HOUR)),
(6, 2, NULL, 'SUBMITTED', 'Complaint submitted by student.', DATE_SUB(NOW(), INTERVAL 54 HOUR)),
(6, 3, 'IN_PROGRESS', 'RESOLVED', 'Cleared obstruction and tested flow.', DATE_SUB(NOW(), INTERVAL 44 HOUR));

INSERT INTO notifications (user_id, complaint_id, title, message, event_type, is_read, created_at) VALUES
(2, 1, 'Complaint In Progress', 'Marcus Reid started working on CF-2026-1001 (Packet loss on 3rd floor Wi-Fi).', 'STATUS_UPDATED', FALSE, DATE_SUB(NOW(), INTERVAL 2 HOUR)),
(2, 3, 'Complaint Resolved', 'CF-2026-1003 has been marked RESOLVED. Please share your feedback.', 'COMPLAINT_RESOLVED', FALSE, DATE_SUB(NOW(), INTERVAL 14 HOUR)),
(4, 1, 'New Assignment', 'You have been assigned ticket CF-2026-1001 in Academic Block A.', 'COMPLAINT_ASSIGNED', TRUE, DATE_SUB(NOW(), INTERVAL 4 HOUR)),
(5, 2, 'Urgent Assignment', 'Critical ticket CF-2026-1002 assigned in Engineering Annex.', 'COMPLAINT_ASSIGNED', FALSE, DATE_SUB(NOW(), INTERVAL 5 HOUR));

INSERT INTO feedback (complaint_id, student_id, rating, comments, created_at) VALUES
(3, 1, 5, 'Workstations were back online before our afternoon operating systems lab. Fast turnaround.', DATE_SUB(NOW(), INTERVAL 10 HOUR)),
(6, 1, 4, 'Drainage works properly now. Appreciated the quick response.', DATE_SUB(NOW(), INTERVAL 36 HOUR));
