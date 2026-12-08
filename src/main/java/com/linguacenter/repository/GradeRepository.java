package com.linguacenter.repository;

import com.linguacenter.entity.Grade;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface GradeRepository extends JpaRepository<Grade, Long> {
    Optional<Grade> findByEnrollmentId(Long enrollmentId);
    List<Grade> findByEnrollmentCourseClassId(Long classId);
    List<Grade> findByEnrollmentStudentId(Long studentId);
}
