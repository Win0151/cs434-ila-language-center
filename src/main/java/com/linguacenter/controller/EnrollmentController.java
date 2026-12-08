package com.linguacenter.controller;

import com.linguacenter.entity.Enrollment;
import com.linguacenter.entity.User;
import com.linguacenter.repository.CourseClassRepository;
import com.linguacenter.repository.EnrollmentRepository;
import com.linguacenter.repository.UserRepository;
import com.linguacenter.service.DomainLogicService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.Map;

@RestController
@RequestMapping("/api/enrollments")
public class EnrollmentController {
    private final EnrollmentRepository enrollmentRepo;
    private final CourseClassRepository classRepo;
    private final UserRepository userRepo;
    private final DomainLogicService domainLogic;

    public EnrollmentController(EnrollmentRepository enrollmentRepo, CourseClassRepository classRepo,
                                UserRepository userRepo, DomainLogicService domainLogic) {
        this.enrollmentRepo = enrollmentRepo;
        this.classRepo = classRepo;
        this.userRepo = userRepo;
        this.domainLogic = domainLogic;
    }

    public record EnrollRequest(Long studentId, Long classId) {}

    @GetMapping
    public ResponseEntity<?> getAll(@RequestParam(required = false) Long classId, Authentication auth) {
        User current = userRepo.findByEmail(auth.getName()).orElse(null);
        if (current == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();

        if ("STUDENT".equals(current.getRole())) {
            return ResponseEntity.ok(enrollmentRepo.findByStudentId(current.getId()));
        }
        if ("TEACHER".equals(current.getRole())) {
            var myClasses = classRepo.findByTeacherId(current.getId()).stream().map(c -> c.getId()).toList();
            if (classId != null) {
                if (!myClasses.contains(classId)) {
                    return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Bạn không phụ trách lớp này."));
                }
                return ResponseEntity.ok(enrollmentRepo.findByCourseClassId(classId));
            }
            return ResponseEntity.ok(enrollmentRepo.findAll().stream()
                    .filter(e -> myClasses.contains(e.getCourseClass().getId())).toList());
        }
        if (classId != null) return ResponseEntity.ok(enrollmentRepo.findByCourseClassId(classId));
        return ResponseEntity.ok(enrollmentRepo.findAll());
    }

    @PostMapping
    public ResponseEntity<?> enroll(@RequestBody EnrollRequest req, Authentication auth) {
        User current = userRepo.findByEmail(auth.getName()).orElse(null);
        if (current == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();

        Long targetStudentId = "STUDENT".equals(current.getRole()) ? current.getId() : req.studentId();
        if (targetStudentId == null || req.classId() == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Vui lòng chọn đầy đủ học viên và lớp học."));
        }
        var student = userRepo.findById(targetStudentId).orElse(null);
        var courseClass = classRepo.findById(req.classId()).orElse(null);
        if (student == null || courseClass == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Học viên hoặc lớp học không tồn tại."));
        }
        if (enrollmentRepo.existsByStudentIdAndCourseClassId(student.getId(), courseClass.getId())) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", "Học viên đã ghi danh vào lớp này rồi."));
        }
        long currentCount = enrollmentRepo.countByCourseClassId(courseClass.getId());
        if (!domainLogic.canEnrollClass(currentCount, courseClass.getMaxStudents(), courseClass.getStatus())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Lớp học đã đủ sĩ số hoặc đã đóng đăng ký."));
        }
        Enrollment e = new Enrollment();
        e.setStudent(student);
        e.setCourseClass(courseClass);
        return ResponseEntity.status(HttpStatus.CREATED).body(enrollmentRepo.save(e));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> cancelEnrollment(@PathVariable Long id, Authentication auth) {
        User current = userRepo.findByEmail(auth.getName()).orElse(null);
        if (current == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();

        var enrollment = enrollmentRepo.findById(id).orElse(null);
        if (enrollment == null) {
            return ResponseEntity.notFound().build();
        }
        boolean isOwner = "STUDENT".equals(current.getRole()) && enrollment.getStudent().getId().equals(current.getId());
        boolean isStaff = "STAFF".equals(current.getRole());
        if (!isOwner && !isStaff) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Bạn không có quyền hủy ghi danh này."));
        }
        if (enrollment.getTuitionPaid().compareTo(BigDecimal.ZERO) > 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "Lớp đã phát sinh đóng học phí, vui lòng liên hệ quầy ghi danh để xử lý."));
        }
        enrollmentRepo.delete(enrollment);
        return ResponseEntity.ok(Map.of("cancelled", true));
    }
}
