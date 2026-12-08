package com.linguacenter.service;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class DomainLogicServiceTest {
    private final DomainLogicService service = new DomainLogicService();

    @Test
    void calculateFinalScore_ShouldReturnPass_WhenAverageAtLeast5() {
        var res = service.calculateFinalScore(7.0, 6.5, 8.0, 6.5);
        assertEquals(7.0, res.finalScore());
        assertEquals("PASS", res.result());
    }

    @Test
    void calculateFinalScore_ShouldReturnFail_WhenAverageBelow5() {
        var res = service.calculateFinalScore(4.0, 4.5, 5.0, 4.0);
        assertEquals(4.38, res.finalScore());
        assertEquals("FAIL", res.result());
    }

    @Test
    void calculateFinalScore_ShouldThrow_WhenOutOfRange() {
        assertThrows(IllegalArgumentException.class,
                () -> service.calculateFinalScore(11.0, 5.0, 5.0, 5.0));
    }

    @Test
    void resolvePaymentStatus_ShouldReturnCorrectStatuses() {
        assertEquals("UNPAID", service.resolvePaymentStatus(5000000, 0));
        assertEquals("PARTIAL", service.resolvePaymentStatus(5000000, 2000000));
        assertEquals("PAID", service.resolvePaymentStatus(5000000, 5000000));
    }

    @Test
    void resolvePaymentStatus_ShouldThrow_WhenNegativeAmount() {
        assertThrows(IllegalArgumentException.class,
                () -> service.resolvePaymentStatus(5000000, -100));
    }

    @Test
    void canEnrollClass_ShouldValidateCapacityAndStatus() {
        assertTrue(service.canEnrollClass(10, 20, "OPEN"));
        assertFalse(service.canEnrollClass(20, 20, "OPEN"));
        assertFalse(service.canEnrollClass(10, 20, "CLOSED"));
    }

    @Test
    void generateReceiptCode_ShouldFollowFormat() {
        String code = service.generateReceiptCode(15);
        assertTrue(code.startsWith("PT-"));
        assertTrue(code.endsWith("-0015"));
    }
}
