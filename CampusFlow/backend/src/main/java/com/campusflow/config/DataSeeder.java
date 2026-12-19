package com.campusflow.config;

import com.campusflow.entity.ComplaintCategory;
import com.campusflow.entity.Priority;
import com.campusflow.entity.Role;
import com.campusflow.entity.Staff;
import com.campusflow.entity.StaffAvailability;
import com.campusflow.entity.Student;
import com.campusflow.entity.User;
import com.campusflow.repository.ComplaintCategoryRepository;
import com.campusflow.repository.StaffRepository;
import com.campusflow.repository.StudentRepository;
import com.campusflow.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;

@Configuration
public class DataSeeder {

    @Bean
    public CommandLineRunner syncDemoPasswordHashes(
            UserRepository userRepository,
            StudentRepository studentRepository,
            StaffRepository staffRepository,
            ComplaintCategoryRepository categoryRepository,
            PasswordEncoder passwordEncoder
    ) {
        return args -> {
            String encodedDemoPassword = passwordEncoder.encode("Password@123");

            User admin = userRepository.findByEmailIgnoreCase("admin@campusflow.edu").orElse(null);
            if (admin == null) {
                admin = new User();
                admin.setFullName("Dr. Elena Vance");
                admin.setEmail("admin@campusflow.edu");
                admin.setPasswordHash(encodedDemoPassword);
                admin.setPhone("+1-555-0101");
                admin.setRole(Role.ADMIN);
                admin.setActive(true);
                userRepository.save(admin);
            } else if (!passwordEncoder.matches("Password@123", admin.getPasswordHash())) {
                admin.setPasswordHash(encodedDemoPassword);
                userRepository.save(admin);
            }

            User studentUser = userRepository.findByEmailIgnoreCase("student@campusflow.edu").orElse(null);
            if (studentUser == null) {
                studentUser = new User();
                studentUser.setFullName("Aarav Sharma");
                studentUser.setEmail("student@campusflow.edu");
                studentUser.setPasswordHash(encodedDemoPassword);
                studentUser.setPhone("+1-555-0102");
                studentUser.setRole(Role.STUDENT);
                studentUser.setActive(true);
                studentUser = userRepository.save(studentUser);

                Student student = new Student();
                student.setUser(studentUser);
                String roll = studentRepository.existsByStudentRollNumberIgnoreCase("CS2024018")
                        ? "DEMO-CS-" + studentUser.getId()
                        : "CS2024018";
                student.setStudentRollNumber(roll);
                student.setDepartment("Computer Science & Engineering");
                student.setAcademicYear(3);
                student.setHostelBlock("North Residence Hall B");
                student.setRoomNumber("B-304");
                studentRepository.save(student);
            } else if (!passwordEncoder.matches("Password@123", studentUser.getPasswordHash())) {
                studentUser.setPasswordHash(encodedDemoPassword);
                userRepository.save(studentUser);
            }

            User staffUser = userRepository.findByEmailIgnoreCase("staff@campusflow.edu").orElse(null);
            if (staffUser == null) {
                staffUser = new User();
                staffUser.setFullName("Marcus Reid");
                staffUser.setEmail("staff@campusflow.edu");
                staffUser.setPasswordHash(encodedDemoPassword);
                staffUser.setPhone("+1-555-0104");
                staffUser.setRole(Role.STAFF);
                staffUser.setActive(true);
                staffUser = userRepository.save(staffUser);

                Staff staff = new Staff();
                staff.setUser(staffUser);
                String empCode = staffRepository.existsByEmployeeCodeIgnoreCase("EMP-IT-101")
                        ? "DEMO-EMP-" + staffUser.getId()
                        : "EMP-IT-101";
                staff.setEmployeeCode(empCode);
                staff.setSpecialization("Network & Lab Systems");
                staff.setDepartment("IT Infrastructure");
                staff.setAvailabilityStatus(StaffAvailability.AVAILABLE);
                staffRepository.save(staff);
            } else if (!passwordEncoder.matches("Password@123", staffUser.getPasswordHash())) {
                staffUser.setPasswordHash(encodedDemoPassword);
                userRepository.save(staffUser);
            }

            if (categoryRepository.count() == 0) {
                List<ComplaintCategory> defaults = List.of(
                        createCategory("Classroom Maintenance", "Projectors, seating, whiteboards, doors, and acoustic panels", Priority.MEDIUM, 48),
                        createCategory("Wi-Fi Connectivity", "Campus wireless access points, dead zones, and authentication drops", Priority.HIGH, 12),
                        createCategory("Computer Laboratory", "Workstation hardware, lab software licenses, and peripherals", Priority.HIGH, 24),
                        createCategory("Electricity & Power", "Power outages, tripped breakers, lighting circuits, and backup UPS", Priority.CRITICAL, 6),
                        createCategory("Water Supply", "Drinking water dispensers, pipe leaks, and pressure issues", Priority.CRITICAL, 8),
                        createCategory("Hostel Maintenance", "Dormitory furniture, locks, laundry machines, and corridor fixtures", Priority.MEDIUM, 36),
                        createCategory("Library Facilities", "Reading room climate, study carrels, and digital catalog terminals", Priority.LOW, 72),
                        createCategory("Washroom Cleanliness", "Sanitation, supplies replenishment, and drainage maintenance", Priority.HIGH, 12),
                        createCategory("Campus Transportation", "Shuttle schedule disruptions, bus AC, and stop signage", Priority.MEDIUM, 24),
                        createCategory("Other Campus Issues", "General campus grounds, pathways, and miscellaneous requests", Priority.LOW, 72)
                );
                categoryRepository.saveAll(defaults);
            }
        };
    }

    private static ComplaintCategory createCategory(String name, String description, Priority defaultPriority, int slaHours) {
        ComplaintCategory category = new ComplaintCategory();
        category.setName(name);
        category.setDescription(description);
        category.setDefaultPriority(defaultPriority);
        category.setSlaHours(slaHours);
        category.setActive(true);
        return category;
    }
}
