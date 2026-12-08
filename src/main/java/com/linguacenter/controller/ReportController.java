package com.linguacenter.controller;

import com.linguacenter.entity.*;
import com.linguacenter.repository.*;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.*;

@RestController
@RequestMapping("/api/reports")
public class ReportController {
    private final CourseRepository courseRepo;
    private final CourseClassRepository classRepo;
    private final UserRepository userRepo;
    private final EnrollmentRepository enrollmentRepo;
    private final PaymentRepository paymentRepo;
    private final GradeRepository gradeRepo;
    private final AttendanceRepository attendanceRepo;

    public ReportController(CourseRepository courseRepo, CourseClassRepository classRepo,
                            UserRepository userRepo, EnrollmentRepository enrollmentRepo,
                            PaymentRepository paymentRepo, GradeRepository gradeRepo,
                            AttendanceRepository attendanceRepo) {
        this.courseRepo = courseRepo;
        this.classRepo = classRepo;
        this.userRepo = userRepo;
        this.enrollmentRepo = enrollmentRepo;
        this.paymentRepo = paymentRepo;
        this.gradeRepo = gradeRepo;
        this.attendanceRepo = attendanceRepo;
    }

    @GetMapping("/overview")
    public Map<String, Object> overview() {
        long totalCourses = courseRepo.count();
        long totalClasses = classRepo.count();
        long totalStudents = userRepo.findByRole("STUDENT").size();
        long totalTeachers = userRepo.findByRole("TEACHER").size();
        List<Enrollment> enrollments = enrollmentRepo.findAll();
        long totalEnrollments = enrollments.size();

        List<Payment> payments = paymentRepo.findAll();
        BigDecimal totalRevenue = payments.stream()
                .map(Payment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        BigDecimal totalExpected = enrollments.stream()
                .map(e -> e.getCourseClass().getCourse().getTuitionFee())
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal totalDebt = totalExpected.subtract(totalRevenue).max(BigDecimal.ZERO);

        // Revenue by course
        Map<String, BigDecimal> revByCourse = new LinkedHashMap<>();
        for (Course c : courseRepo.findAll()) {
            revByCourse.put(c.getCode(), BigDecimal.ZERO);
        }
        for (Payment p : payments) {
            String code = p.getEnrollment().getCourseClass().getCourse().getCode();
            revByCourse.put(code, revByCourse.getOrDefault(code, BigDecimal.ZERO).add(p.getAmount()));
        }
        List<Map<String, Object>> revenueByCourse = revByCourse.entrySet().stream()
                .map(e -> Map.<String, Object>of("code", e.getKey(), "amount", e.getValue()))
                .toList();

        // Payment methods
        BigDecimal bankTotal = payments.stream().filter(p -> "BANK_TRANSFER".equals(p.getMethod()))
                .map(Payment::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal cashTotal = payments.stream().filter(p -> "CASH".equals(p.getMethod()))
                .map(Payment::getAmount).reduce(BigDecimal.ZERO, BigDecimal::add);

        // Payment status breakdown
        long paidCount = enrollments.stream().filter(e -> "PAID".equals(e.getPaymentStatus())).count();
        long partialCount = enrollments.stream().filter(e -> "PARTIAL".equals(e.getPaymentStatus())).count();
        long unpaidCount = enrollments.stream().filter(e -> "UNPAID".equals(e.getPaymentStatus())).count();

        // Grades breakdown
        List<Grade> grades = gradeRepo.findAll();
        long passedCount = grades.stream().filter(g -> "PASS".equals(g.getResult())).count();
        long failedCount = grades.stream().filter(g -> "FAIL".equals(g.getResult())).count();
        double passRate = grades.isEmpty() ? 0.0 : Math.round((passedCount * 1000.0) / grades.size()) / 10.0;

        // Attendance breakdown
        List<Attendance> attendances = attendanceRepo.findAll();
        long presentCount = attendances.stream().filter(a -> "PRESENT".equals(a.getStatus())).count();
        long lateCount = attendances.stream().filter(a -> "LATE".equals(a.getStatus())).count();
        long absentCount = attendances.stream().filter(a -> "ABSENT".equals(a.getStatus())).count();
        double attendanceRate = attendances.isEmpty() ? 0.0
                : Math.round(((presentCount + lateCount) * 1000.0) / attendances.size()) / 10.0;

        var classStats = classRepo.findAll().stream().map(cl -> Map.<String, Object>of(
                "className", cl.getName(),
                "courseName", cl.getCourse().getName(),
                "teacherName", cl.getTeacher() != null ? cl.getTeacher().getFullName() : "Chưa phân công",
                "enrolled", enrollmentRepo.countByCourseClassId(cl.getId()),
                "maxStudents", cl.getMaxStudents()
        )).toList();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("totalCourses", totalCourses);
        result.put("totalClasses", totalClasses);
        result.put("totalStudents", totalStudents);
        result.put("totalTeachers", totalTeachers);
        result.put("totalEnrollments", totalEnrollments);
        result.put("totalRevenue", totalRevenue);
        result.put("totalExpected", totalExpected);
        result.put("totalDebt", totalDebt);
        result.put("passRate", passRate);
        result.put("attendanceRate", attendanceRate);
        result.put("revenueByCourse", revenueByCourse);
        result.put("paymentMethods", Map.of("BANK_TRANSFER", bankTotal, "CASH", cashTotal));
        result.put("paymentStatuses", Map.of("PAID", paidCount, "PARTIAL", partialCount, "UNPAID", unpaidCount));
        result.put("gradeStats", Map.of("PASS", passedCount, "FAIL", failedCount));
        result.put("attendanceStats", Map.of("PRESENT", presentCount, "LATE", lateCount, "ABSENT", absentCount));
        result.put("classStats", classStats);
        return result;
    }
}
