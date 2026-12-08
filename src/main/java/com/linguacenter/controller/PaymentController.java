package com.linguacenter.controller;

import com.linguacenter.entity.Payment;
import com.linguacenter.entity.User;
import com.linguacenter.repository.EnrollmentRepository;
import com.linguacenter.repository.PaymentRepository;
import com.linguacenter.repository.UserRepository;
import com.linguacenter.service.DomainLogicService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.Map;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {
    private final PaymentRepository paymentRepo;
    private final EnrollmentRepository enrollmentRepo;
    private final UserRepository userRepo;
    private final DomainLogicService domainLogic;

    public PaymentController(PaymentRepository paymentRepo, EnrollmentRepository enrollmentRepo,
                             UserRepository userRepo, DomainLogicService domainLogic) {
        this.paymentRepo = paymentRepo;
        this.enrollmentRepo = enrollmentRepo;
        this.userRepo = userRepo;
        this.domainLogic = domainLogic;
    }

    public record CreatePaymentRequest(Long enrollmentId, BigDecimal amount, String method) {}

    @GetMapping
    public ResponseEntity<?> getAll(Authentication auth) {
        User current = userRepo.findByEmail(auth.getName()).orElse(null);
        if (current == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();

        if ("ADMIN".equals(current.getRole()) || "STAFF".equals(current.getRole())) {
            return ResponseEntity.ok(paymentRepo.findAllByOrderByPaidAtDesc());
        }
        if ("STUDENT".equals(current.getRole())) {
            return ResponseEntity.ok(paymentRepo.findByEnrollmentStudentIdOrderByPaidAtDesc(current.getId()));
        }
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Bạn không có quyền xem dữ liệu thu chi."));
    }

    @PostMapping
    public ResponseEntity<?> create(@RequestBody CreatePaymentRequest req, Authentication auth) {
        User current = userRepo.findByEmail(auth.getName()).orElse(null);
        if (current == null) return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();

        var enrollment = enrollmentRepo.findById(req.enrollmentId()).orElse(null);
        if (enrollment == null || req.amount() == null || req.amount().compareTo(BigDecimal.ZERO) <= 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "Dữ liệu thanh toán không hợp lệ."));
        }
        if ("STUDENT".equals(current.getRole()) && !enrollment.getStudent().getId().equals(current.getId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Bạn chỉ được nộp học phí cho hồ sơ của chính mình."));
        }
        BigDecimal totalFee = enrollment.getCourseClass().getCourse().getTuitionFee();
        BigDecimal remain = totalFee.subtract(enrollment.getTuitionPaid()).max(BigDecimal.ZERO);
        if (req.amount().compareTo(remain) > 0) {
            return ResponseEntity.badRequest().body(Map.of("message", "Số tiền nộp vượt quá học phí còn nợ."));
        }

        Payment p = new Payment();
        p.setEnrollment(enrollment);
        p.setAmount(req.amount());
        p.setMethod(req.method() != null ? req.method() : ("STUDENT".equals(current.getRole()) ? "BANK_TRANSFER" : "CASH"));
        p.setReceiptCode(domainLogic.generateReceiptCode(paymentRepo.count() + 1));
        p.setCreatedBy(current);
        paymentRepo.save(p);

        BigDecimal newPaid = enrollment.getTuitionPaid().add(req.amount());
        enrollment.setTuitionPaid(newPaid);
        enrollment.setPaymentStatus(domainLogic.resolvePaymentStatus(totalFee.doubleValue(), newPaid.doubleValue()));
        enrollmentRepo.save(enrollment);

        return ResponseEntity.status(HttpStatus.CREATED).body(p);
    }
}
