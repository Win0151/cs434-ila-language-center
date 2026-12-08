package com.linguacenter.repository;

import com.linguacenter.entity.CourseClass;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CourseClassRepository extends JpaRepository<CourseClass, Long> {
    List<CourseClass> findByTeacherId(Long teacherId);
}
