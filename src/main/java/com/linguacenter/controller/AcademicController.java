package com.linguacenter.controller;

import com.linguacenter.entity.*;
import com.linguacenter.repository.*;
import com.linguacenter.service.DomainLogicService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/academic")
public class AcademicController {
    private final ClassSessionRepository sessionRepo;
    private final AttendanceRepository attendanceRepo;
    private final GradeRepository gradeRepo;
    private final CourseClassRepository classRepo;
    private final UserRepository userRepo;
    private final EnrollmentRepository enrollmentRepo;
    private final DomainLogicService domainLogic;

    public AcademicController(ClassSessionRepository sessionRepo, AttendanceRepository attendanceRepo,
                              GradeRepository gradeRepo, CourseClassRepository classRepo,
                              UserRepository userRepo, EnrollmentRepository enrollmentRepo,
                              DomainLogicService domainLogic) {
        this.sessionRepo = sessionRepo;
        this.attendanceRepo = attendanceRepo;
        this.gradeRepo = gradeRepo;
        this.classRepo = classRepo;
        this.userRepo = userRepo;
        this.enrollmentRepo = enrollmentRepo;
        this.domainLogic = domainLogic;
    }

    public record CreateSessionRequest(Integer sessionNumber, LocalDate sessionDate, String startTime, String endTime, String topic) {}
    public record AttendanceItem(Long studentId, String status, String note) {}
    public record SaveGradeRequest(Long enrollmentId, double listening, double speaking, double reading, double writing) {}

    private boolean isTeacherOfClass(CourseClass cl, Authentication auth) {
        if (auth == null || cl == null || cl.getTeacher() == null) return false;
        return cl.getTeacher().getEmail().equalsIgnoreCase(auth.getName());
    }

    @GetMapping("/classes/{classId}/sessions")
    public List<ClassSession> getSessions(@PathVariable Long classId) {
        return sessionRepo.findByCourseClassIdOrderBySessionNumberAsc(classId);
    }

    @PostMapping("/classes/{classId}/sessions")
    public ResponseEntity<?> createSession(@PathVariable Long classId, @RequestBody CreateSessionRequest req, Authentication auth) {
        var cl = classRepo.findById(classId).orElse(null);
        if (cl == null) return ResponseEntity.notFound().build();
        if (!isTeacherOfClass(cl, auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Chỉ giảng viên phụ trách lớp này mới được tạo buổi học."));
        }
        int nextNum = sessionRepo.findByCourseClassIdOrderBySessionNumberAsc(classId).size() + 1;
        ClassSession s = new ClassSession();
        s.setCourseClass(cl);
        s.setSessionNumber(req.sessionNumber() != null ? req.sessionNumber() : nextNum);
        s.setSessionDate(req.sessionDate() != null ? req.sessionDate() : LocalDate.now());
        s.setStartTime(req.startTime() != null ? req.startTime() : "18:00");
        s.setEndTime(req.endTime() != null ? req.endTime() : "19:30");
        s.setTopic(req.topic());
        return ResponseEntity.status(HttpStatus.CREATED).body(sessionRepo.save(s));
    }

    @GetMapping("/sessions/{sessionId}/attendances")
    public List<Attendance> getAttendances(@PathVariable Long sessionId) {
        return attendanceRepo.findBySessionId(sessionId);
    }

    @PostMapping("/sessions/{sessionId}/attendances")
    public ResponseEntity<?> saveAttendances(@PathVariable Long sessionId, @RequestBody List<AttendanceItem> items, Authentication auth) {
        var session = sessionRepo.findById(sessionId).orElse(null);
        if (session == null) return ResponseEntity.notFound().build();
        if (!isTeacherOfClass(session.getCourseClass(), auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Chỉ giảng viên phụ trách lớp mới được điểm danh."));
        }
        for (AttendanceItem item : items) {
            var student = userRepo.findById(item.studentId()).orElse(null);
            if (student == null) continue;
            Attendance att = attendanceRepo.findBySessionIdAndStudentId(sessionId, item.studentId())
                    .orElse(new Attendance());
            att.setSession(session);
            att.setStudent(student);
            att.setStatus(item.status() != null ? item.status() : "PRESENT");
            att.setNote(item.note());
            attendanceRepo.save(att);
        }
        return ResponseEntity.ok(attendanceRepo.findBySessionId(sessionId));
    }

    @GetMapping("/classes/{classId}/grades")
    public List<Grade> getGradesByClass(@PathVariable Long classId) {
        return gradeRepo.findByEnrollmentCourseClassId(classId);
    }

    @GetMapping("/students/{studentId}/grades")
    public List<Grade> getGradesByStudent(@PathVariable Long studentId) {
        return gradeRepo.findByEnrollmentStudentId(studentId);
    }

    @PostMapping("/grades")
    public ResponseEntity<?> saveGrade(@RequestBody SaveGradeRequest req, Authentication auth) {
        var enrollment = enrollmentRepo.findById(req.enrollmentId()).orElse(null);
        if (enrollment == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Không tìm thấy hồ sơ ghi danh."));
        }
        if (!isTeacherOfClass(enrollment.getCourseClass(), auth)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Chỉ giảng viên phụ trách lớp mới được nhập điểm."));
        }
        var calc = domainLogic.calculateFinalScore(req.listening(), req.speaking(), req.reading(), req.writing());
        Grade grade = gradeRepo.findByEnrollmentId(req.enrollmentId()).orElse(new Grade());
        grade.setEnrollment(enrollment);
        grade.setListening(req.listening());
        grade.setSpeaking(req.speaking());
        grade.setReading(req.reading());
        grade.setWriting(req.writing());
        grade.setFinalScore(calc.finalScore());
        grade.setResult(calc.result());
        grade.setUpdatedAt(LocalDateTime.now());
        return ResponseEntity.ok(gradeRepo.save(grade));
    }
}
