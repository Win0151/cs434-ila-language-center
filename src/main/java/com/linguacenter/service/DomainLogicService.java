package com.linguacenter.service;

import org.springframework.stereotype.Service;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

@Service
public class DomainLogicService {

    public record GradeResult(double finalScore, String result) {}

    public GradeResult calculateFinalScore(double listening, double speaking, double reading, double writing) {
        double[] skills = {listening, speaking, reading, writing};
        for (double s : skills) {
            if (s < 0 || s > 10) {
                throw new IllegalArgumentException("Điểm thành phần phải nằm trong khoảng từ 0 đến 10.");
            }
        }
        double avg = (listening + speaking + reading + writing) / 4.0;
        double rounded = BigDecimal.valueOf(avg).setScale(2, RoundingMode.HALF_UP).doubleValue();
        return new GradeResult(rounded, rounded >= 5.0 ? "PASS" : "FAIL");
    }

    public String resolvePaymentStatus(double tuitionFee, double totalPaid) {
        if (tuitionFee < 0 || totalPaid < 0) {
            throw new IllegalArgumentException("Số tiền học phí không hợp lệ.");
        }
        if (totalPaid == 0) return "UNPAID";
        if (totalPaid < tuitionFee) return "PARTIAL";
        return "PAID";
    }

    public boolean canEnrollClass(long currentCount, int maxStudents, String classStatus) {
        return ("OPEN".equalsIgnoreCase(classStatus) || "IN_PROGRESS".equalsIgnoreCase(classStatus))
                && currentCount < maxStudents;
    }

    public String generateReceiptCode(long sequence) {
        String datePart = LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE);
        return String.format("PT-%s-%04d", datePart, sequence);
    }
}
