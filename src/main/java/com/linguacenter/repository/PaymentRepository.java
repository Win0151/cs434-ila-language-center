package com.linguacenter.repository;

import com.linguacenter.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    List<Payment> findAllByOrderByPaidAtDesc();
    List<Payment> findByEnrollmentStudentIdOrderByPaidAtDesc(Long studentId);
}
