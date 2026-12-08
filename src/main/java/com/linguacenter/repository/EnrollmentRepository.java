package com.linguacenter.repository;

import com.linguacenter.entity.Enrollment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface EnrollmentRepository extends JpaRepository<Enrollment, Long> {
    List<Enrollment> findByCourseClassId(Long classId);
    List<Enrollment> findByStudentId(Long studentId);
    long countByCourseClassId(Long classId);
    boolean existsByStudentIdAndCourseClassId(Long studentId, Long classId);
}
