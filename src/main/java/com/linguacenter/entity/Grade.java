package com.linguacenter.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "grades")
public class Grade {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(optional = false, fetch = FetchType.EAGER)
    @JoinColumn(name = "enrollment_id", unique = true)
    private Enrollment enrollment;

    private Double listening = 0.0;
    private Double speaking = 0.0;
    private Double reading = 0.0;
    private Double writing = 0.0;
    private Double finalScore = 0.0;

    @Column(length = 10)
    private String result; // PASS, FAIL

    private LocalDateTime updatedAt = LocalDateTime.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Enrollment getEnrollment() { return enrollment; }
    public void setEnrollment(Enrollment enrollment) { this.enrollment = enrollment; }
    public Double getListening() { return listening; }
    public void setListening(Double listening) { this.listening = listening; }
    public Double getSpeaking() { return speaking; }
    public void setSpeaking(Double speaking) { this.speaking = speaking; }
    public Double getReading() { return reading; }
    public void setReading(Double reading) { this.reading = reading; }
    public Double getWriting() { return writing; }
    public void setWriting(Double writing) { this.writing = writing; }
    public Double getFinalScore() { return finalScore; }
    public void setFinalScore(Double finalScore) { this.finalScore = finalScore; }
    public String getResult() { return result; }
    public void setResult(String result) { this.result = result; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
