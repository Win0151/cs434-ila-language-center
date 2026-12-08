package com.linguacenter.repository;

import com.linguacenter.entity.ClassSession;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ClassSessionRepository extends JpaRepository<ClassSession, Long> {
    List<ClassSession> findByCourseClassIdOrderBySessionNumberAsc(Long classId);
}
