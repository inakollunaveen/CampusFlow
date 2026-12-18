# CampusFlow – Smart Campus Issue & Complaint Management System

CampusFlow is a full-stack campus operations platform connecting **Students**, **Facility Administrators**, and **Maintenance Staff** around an SLA-tracked complaint lifecycle.

## 1. Architecture Overview

- **Backend (`CampusFlow/backend/`)**: Java 21, Spring Boot 3.4, Spring Web, Spring Data JPA (Hibernate), Spring Security + JJWT (stateless Bearer JWT + BCrypt password hashing), Bean Validation, and secure multipart file storage.
- **Database (`CampusFlow/database/campusflow_schema.sql`)**: MySQL 8 normalized schema with 9 tables (`users`, `students`, `staff`, `complaint_categories`, `complaints`, `complaint_assignments`, `complaint_history`, `notifications`, `feedback`), foreign keys, check constraints, and search indexes.
- **Frontend (`src/` at workspace root)**: React 19, TypeScript/JSX, Tailwind CSS, React Router, Axios (`/src/services/api.ts`), and Recharts analytics.
- **Preview Bridge (`server.ts`)**: Because the AI Studio preview container runs Node.js without a local JDK or MySQL daemon, `server.ts` serves the Vite frontend on port 3000 and either proxies `/api/*` to Spring Boot when `SPRING_BOOT_URL` is configured or provides an in-memory API mirror matching the Spring Boot REST contract for live preview testing.

## 2. Project Structure

```text
CampusFlow/
  backend/
    pom.xml
    src/main/resources/application.properties
    src/main/java/com/campusflow/
      config/          (SecurityConfig, DataSeeder)
      controller/      (Auth, Student, Complaint, Staff, Admin, Category, Notification, Feedback, File)
      dto/             (ApiResponse, AuthDto, ComplaintDto, AdminDto, ProfileDto, FeedbackDto, NotificationDto)
      entity/          (User, Student, Staff, ComplaintCategory, Complaint, ComplaintAssignment, ComplaintHistory, Notification, Feedback)
      exception/       (GlobalExceptionHandler, ResourceNotFoundException, BadRequestException, UnauthorizedException)
      repository/      (Spring Data JPA repositories + JpaSpecificationExecutor)
      security/        (JwtService, JwtAuthenticationFilter, CustomUserDetailsService)
      service/         (Service interfaces & service/impl/ implementations)
      util/            (SmartPriorityEngine, FileStorageService)
  database/
    campusflow_schema.sql
  postman/
    CampusFlow.postman_collection.json
  README.md

src/                   (React + Axios + Tailwind + React Router frontend)
```

## 3. MySQL 8 Setup

1. Ensure MySQL 8 is running locally.
2. Execute the schema and seed script:
   ```bash
   mysql -u root -p < CampusFlow/database/campusflow_schema.sql
   ```
3. Configure environment variables (see `.env.example`):
   ```bash
   export DB_URL="jdbc:mysql://localhost:3306/campusflow_db"
   export DB_USERNAME="root"
   export DB_PASSWORD="your_mysql_password"
   export JWT_SECRET="your_256_bit_secret_key_at_least_32_characters"
   ```

## 4. Running the Java Spring Boot Backend

```bash
cd CampusFlow/backend
mvn clean spring-boot:run
```
Spring Boot starts on `http://localhost:8080`.

## 5. Connecting the React Frontend to Spring Boot

To connect the React frontend directly to your running Spring Boot server:

```bash
export CAMPUSFLOW_SPRING_URL="http://localhost:8080"
npm install
npm run dev
```
Or configure `VITE_API_BASE_URL=http://localhost:8080/api` when building the React client.

## 6. Sample Test Accounts

All seeded accounts use password `Password@123`:

| Role | Email | Portal |
| :--- | :--- | :--- |
| **Administrator** | `admin@campusflow.edu` | `/admin/dashboard` |
| **Student** | `student@campusflow.edu` | `/student/dashboard` |
| **Student** | `maya.lin@campusflow.edu` | `/student/dashboard` |
| **Maintenance Staff** | `staff@campusflow.edu` | `/staff/dashboard` |
| **Maintenance Staff** | `priya.staff@campusflow.edu` | `/staff/dashboard` |

## 7. REST API Endpoints Summary

- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`
- **Student Profile**: `GET /api/students/profile`, `PUT /api/students/profile`
- **Complaints**: `POST /api/complaints`, `GET /api/complaints/check-duplicates`, `GET /api/complaints/my`, `GET /api/complaints/{id}`, `GET /api/complaints`, `PUT /api/complaints/{id}/assign`, `PUT /api/complaints/{id}/status`, `PUT /api/complaints/{id}/reopen`
- **Staff**: `GET /api/staff/assigned-complaints`, `PUT /api/staff/complaints/{id}/resolve`, `GET /api/staff/profile`
- **Admin**: `GET /api/admin/dashboard`, `GET /api/admin/analytics`, `GET /api/admin/students`, `GET /api/admin/staff`, `POST /api/admin/staff`, `PUT /api/admin/users/{id}/toggle-active`, `POST /api/admin/categories`, `PUT /api/admin/categories/{id}`, `GET /api/admin/feedback`
- **Notifications & Feedback**: `GET /api/notifications`, `PUT /api/notifications/{id}/read`, `POST /api/feedback`
- **File Uploads**: `POST /api/files/upload`, `GET /api/files/{filename}`
