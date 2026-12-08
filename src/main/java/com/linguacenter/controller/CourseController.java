package com.linguacenter.controller;

import com.linguacenter.entity.Course;
import com.linguacenter.repository.CourseRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/courses")
public class CourseController {
    private final CourseRepository courseRepo;

    public CourseController(CourseRepository courseRepo) {
        this.courseRepo = courseRepo;
    }

    @GetMapping
    public List<Course> getAll() {
        return courseRepo.findAll();
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody Course course) {
        if (course.getCode() == null || course.getName() == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Thiếu mã hoặc tên khóa học."));
        }
        if (courseRepo.existsByCode(course.getCode())) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", "Mã khóa học đã tồn tại."));
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(courseRepo.save(course));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> update(@PathVariable Long id, @RequestBody Course body) {
        return courseRepo.findById(id).map(existing -> {
            existing.setName(body.getName());
            existing.setLanguage(body.getLanguage());
            existing.setLevel(body.getLevel());
            existing.setTotalSessions(body.getTotalSessions());
            existing.setTuitionFee(body.getTuitionFee());
            existing.setDescription(body.getDescription());
            if (body.getStatus() != null) existing.setStatus(body.getStatus());
            return ResponseEntity.ok(courseRepo.save(existing));
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        if (!courseRepo.existsById(id)) return ResponseEntity.notFound().build();
        courseRepo.deleteById(id);
        return ResponseEntity.ok(Map.of("deleted", true));
    }
}
