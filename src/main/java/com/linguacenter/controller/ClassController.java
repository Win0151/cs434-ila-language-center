package com.linguacenter.controller;

import com.linguacenter.entity.CourseClass;
import com.linguacenter.repository.CourseClassRepository;
import com.linguacenter.repository.CourseRepository;
import com.linguacenter.repository.EnrollmentRepository;
import com.linguacenter.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/classes")
public class ClassController {
    private final CourseClassRepository classRepo;
    private final CourseRepository courseRepo;
    private final UserRepository userRepo;
    private final EnrollmentRepository enrollmentRepo;

    public ClassController(CourseClassRepository classRepo, CourseRepository courseRepo,
                           UserRepository userRepo, EnrollmentRepository enrollmentRepo) {
        this.classRepo = classRepo;
        this.courseRepo = courseRepo;
        this.userRepo = userRepo;
        this.enrollmentRepo = enrollmentRepo;
    }

    public record CreateClassRequest(Long courseId, Long teacherId, String name, String room,
                                     LocalDate startDate, LocalDate endDate, String scheduleText, Integer maxStudents) {}

    public record ClassView(Long id, String name, String room, LocalDate startDate, LocalDate endDate,
                            String scheduleText, Integer maxStudents, long enrolledCount, String status,
                            Object course, Object teacher) {}

    @GetMapping
    public List<ClassView> getAll() {
        return classRepo.findAll().stream().map(cl -> new ClassView(
                cl.getId(), cl.getName(), cl.getRoom(), cl.getStartDate(), cl.getEndDate(),
                cl.getScheduleText(), cl.getMaxStudents(), enrollmentRepo.countByCourseClassId(cl.getId()),
                cl.getStatus(), cl.getCourse(), cl.getTeacher()
        )).toList();
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody CreateClassRequest req) {
        var course = courseRepo.findById(req.courseId()).orElse(null);
        if (course == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Khóa học không tồn tại."));
        }
        CourseClass cl = new CourseClass();
        cl.setCourse(course);
        if (req.teacherId() != null) {
            userRepo.findById(req.teacherId()).ifPresent(cl::setTeacher);
        }
        cl.setName(req.name());
        cl.setRoom(req.room());
        cl.setStartDate(req.startDate() != null ? req.startDate() : LocalDate.now().plusDays(7));
        cl.setEndDate(req.endDate() != null ? req.endDate() : LocalDate.now().plusMonths(3));
        cl.setScheduleText(req.scheduleText());
        cl.setMaxStudents(req.maxStudents() != null ? req.maxStudents() : 25);
        return ResponseEntity.status(HttpStatus.CREATED).body(classRepo.save(cl));
    }
}
