package com.linguacenter.config;

import com.linguacenter.entity.*;
import com.linguacenter.repository.*;
import com.linguacenter.service.DomainLogicService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;

@Component
public class DataSeeder implements CommandLineRunner {
    private final UserRepository userRepo;
    private final CourseRepository courseRepo;
    private final CourseClassRepository classRepo;
    private final EnrollmentRepository enrollmentRepo;
    private final ClassSessionRepository sessionRepo;
    private final AttendanceRepository attendanceRepo;
    private final GradeRepository gradeRepo;
    private final PaymentRepository paymentRepo;
    private final PasswordEncoder passwordEncoder;
    private final DomainLogicService domainLogic;

    public DataSeeder(UserRepository userRepo, CourseRepository courseRepo,
                      CourseClassRepository classRepo, EnrollmentRepository enrollmentRepo,
                      ClassSessionRepository sessionRepo, AttendanceRepository attendanceRepo,
                      GradeRepository gradeRepo, PaymentRepository paymentRepo,
                      PasswordEncoder passwordEncoder, DomainLogicService domainLogic) {
        this.userRepo = userRepo;
        this.courseRepo = courseRepo;
        this.classRepo = classRepo;
        this.enrollmentRepo = enrollmentRepo;
        this.sessionRepo = sessionRepo;
        this.attendanceRepo = attendanceRepo;
        this.gradeRepo = gradeRepo;
        this.paymentRepo = paymentRepo;
        this.passwordEncoder = passwordEncoder;
        this.domainLogic = domainLogic;
    }

    private User saveUser(String name, String email, String phone, String role) {
        User u = new User();
        u.setFullName(name);
        u.setEmail(email);
        u.setPhone(phone);
        u.setRole(role);
        u.setPasswordHash(passwordEncoder.encode("123456"));
        return userRepo.save(u);
    }

    private Course saveCourse(String code, String name, String lang, String level, int sessions, String fee, String desc) {
        Course c = new Course();
        c.setCode(code);
        c.setName(name);
        c.setLanguage(lang);
        c.setLevel(level);
        c.setTotalSessions(sessions);
        c.setTuitionFee(new BigDecimal(fee));
        c.setDescription(desc);
        return courseRepo.save(c);
    }

    private Enrollment saveEnrollment(User student, CourseClass cl, String paid, String status) {
        Enrollment e = new Enrollment();
        e.setStudent(student);
        e.setCourseClass(cl);
        e.setTuitionPaid(new BigDecimal(paid));
        e.setPaymentStatus(status);
        return enrollmentRepo.save(e);
    }

    private void savePayment(Enrollment e, String amount, String method, int seq, User staff) {
        Payment p = new Payment();
        p.setEnrollment(e);
        p.setAmount(new BigDecimal(amount));
        p.setMethod(method);
        p.setReceiptCode(domainLogic.generateReceiptCode(seq));
        p.setCreatedBy(staff);
        paymentRepo.save(p);
    }

    private void saveGrade(Enrollment e, double l, double s, double r, double w) {
        var res = domainLogic.calculateFinalScore(l, s, r, w);
        Grade g = new Grade();
        g.setEnrollment(e);
        g.setListening(l); g.setSpeaking(s); g.setReading(r); g.setWriting(w);
        g.setFinalScore(res.finalScore());
        g.setResult(res.result());
        gradeRepo.save(g);
    }

    @Override
    public void run(String... args) {
        if (userRepo.count() > 0) return;

        User admin = saveUser("Võ Nguyễn Trường Giang", "admin@ila-center.edu.vn", "0905111222", "ADMIN");
        User academic = saveUser("Nguyễn Thành Trung", "giaovu@ila-center.edu.vn", "0905222333", "ACADEMIC");
        User staff = saveUser("Nguyễn Minh Thư", "staff@ila-center.edu.vn", "0905333444", "STAFF");
        User t1 = saveUser("Đặng Thị Kiều Oanh", "teacher@ila-center.edu.vn", "0905555666", "TEACHER");
        User t2 = saveUser("Trần Quốc Bảo", "bao.teacher@ila-center.edu.vn", "0905777888", "TEACHER");

        User s1 = saveUser("Nguyễn Minh Anh", "student@ila-center.edu.vn", "0914100200", "STUDENT");
        User s2 = saveUser("Lê Hoàng Nam", "nam.le@ila-center.edu.vn", "0914200300", "STUDENT");
        User s3 = saveUser("Phạm Thảo Vy", "vy.pham@ila-center.edu.vn", "0914300400", "STUDENT");
        User s4 = saveUser("Trần Đức Huy", "huy.tran@ila-center.edu.vn", "0914400500", "STUDENT");
        User s5 = saveUser("Võ Bảo Ngọc", "ngoc.vo@ila-center.edu.vn", "0914500600", "STUDENT");
        User s6 = saveUser("Huỳnh Tấn Phát", "phat.huynh@ila-center.edu.vn", "0914600700", "STUDENT");

        Course c1 = saveCourse("IELTS-55", "IELTS Foundation 5.5+", "Tiếng Anh", "Trung cấp", 36, "6500000", "Luyện 4 kỹ năng chuẩn đầu ra IELTS 5.5+");
        Course c2 = saveCourse("TOEIC-650", "TOEIC Mục tiêu 650+", "Tiếng Anh", "Trung cấp", 30, "4800000", "Chiến lược làm bài Nghe - Đọc TOEIC");
        Course c3 = saveCourse("JP-N5", "Tiếng Nhật Sơ Cấp N5", "Tiếng Nhật", "Sơ cấp", 32, "4200000", "Bảng chữ cái, Minna no Nihongo bài 1-25");
        Course c4 = saveCourse("KR-TOPIK1", "Tiếng Hàn Giao Tiếp Sơ Cấp", "Tiếng Hàn", "Sơ cấp", 28, "3900000", "Giao tiếp cơ bản và luyện thi TOPIK I");

        CourseClass cl1 = new CourseClass();
        cl1.setCourse(c1); cl1.setTeacher(t1); cl1.setName("IELTS-K26-01"); cl1.setRoom("P.302");
        cl1.setStartDate(LocalDate.now().minusDays(14)); cl1.setEndDate(LocalDate.now().plusMonths(3));
        cl1.setScheduleText("Thứ 2 - 4 - 6 (18:00 - 19:30)"); cl1.setMaxStudents(20); cl1.setStatus("OPEN");
        classRepo.save(cl1);

        CourseClass cl2 = new CourseClass();
        cl2.setCourse(c2); cl2.setTeacher(t2); cl2.setName("TOEIC-K26-02"); cl2.setRoom("P.205");
        cl2.setStartDate(LocalDate.now().minusDays(5)); cl2.setEndDate(LocalDate.now().plusMonths(2));
        cl2.setScheduleText("Thứ 3 - 5 - 7 (19:30 - 21:00)"); cl2.setMaxStudents(25); cl2.setStatus("OPEN");
        classRepo.save(cl2);

        CourseClass cl3 = new CourseClass();
        cl3.setCourse(c3); cl3.setTeacher(t1); cl3.setName("JP-N5-K26-01"); cl3.setRoom("P.104");
        cl3.setStartDate(LocalDate.now().plusDays(7)); cl3.setEndDate(LocalDate.now().plusMonths(3));
        cl3.setScheduleText("Thứ 2 - 4 - 6 (19:30 - 21:00)"); cl3.setMaxStudents(18); cl3.setStatus("OPEN");
        classRepo.save(cl3);

        CourseClass cl4 = new CourseClass();
        cl4.setCourse(c4); cl4.setTeacher(t2); cl4.setName("KR-S1-K26-01"); cl4.setRoom("P.108");
        cl4.setStartDate(LocalDate.now().plusDays(10)); cl4.setEndDate(LocalDate.now().plusMonths(2));
        cl4.setScheduleText("Thứ 3 - 5 - 7 (18:00 - 19:30)"); cl4.setMaxStudents(16); cl4.setStatus("OPEN");
        classRepo.save(cl4);

        Enrollment e1 = saveEnrollment(s1, cl1, "6500000", "PAID");
        Enrollment e2 = saveEnrollment(s2, cl1, "3000000", "PARTIAL");
        Enrollment e3 = saveEnrollment(s5, cl1, "6500000", "PAID");
        Enrollment e4 = saveEnrollment(s3, cl2, "4800000", "PAID");
        Enrollment e5 = saveEnrollment(s6, cl2, "2000000", "PARTIAL");
        Enrollment e6 = saveEnrollment(s4, cl3, "0", "UNPAID");
        Enrollment e7 = saveEnrollment(s1, cl4, "3900000", "PAID");

        savePayment(e1, "6500000", "BANK_TRANSFER", 1, staff);
        savePayment(e2, "3000000", "CASH", 2, staff);
        savePayment(e3, "6500000", "BANK_TRANSFER", 3, admin);
        savePayment(e4, "4800000", "BANK_TRANSFER", 4, staff);
        savePayment(e5, "2000000", "CASH", 5, staff);
        savePayment(e7, "3900000", "BANK_TRANSFER", 6, admin);

        ClassSession sess1 = new ClassSession();
        sess1.setCourseClass(cl1); sess1.setSessionNumber(1);
        sess1.setSessionDate(LocalDate.now().minusDays(7));
        sess1.setStartTime("18:00"); sess1.setEndTime("19:30");
        sess1.setTopic("Orientation & Listening Strategy Part 1");
        sessionRepo.save(sess1);

        ClassSession sess2 = new ClassSession();
        sess2.setCourseClass(cl1); sess2.setSessionNumber(2);
        sess2.setSessionDate(LocalDate.now().minusDays(5));
        sess2.setStartTime("18:00"); sess2.setEndTime("19:30");
        sess2.setTopic("Speaking Part 1 & Pronunciation");
        sessionRepo.save(sess2);

        for (Object[] row : new Object[][]{
                {sess1, s1, "PRESENT", "Tích cực phát biểu"},
                {sess1, s2, "LATE", "Trễ 10 phút"},
                {sess1, s5, "PRESENT", ""},
                {sess2, s1, "PRESENT", ""},
                {sess2, s2, "PRESENT", ""},
                {sess2, s5, "ABSENT", "Xin phép nghỉ ốm"}
        }) {
            Attendance a = new Attendance();
            a.setSession((ClassSession) row[0]);
            a.setStudent((User) row[1]);
            a.setStatus((String) row[2]);
            a.setNote((String) row[3]);
            attendanceRepo.save(a);
        }

        saveGrade(e1, 7.5, 7.0, 8.0, 6.5);
        saveGrade(e2, 5.5, 5.0, 6.0, 5.5);
        saveGrade(e3, 4.0, 4.5, 4.5, 4.0);
        saveGrade(e4, 8.0, 7.5, 8.5, 7.0);
    }
}
