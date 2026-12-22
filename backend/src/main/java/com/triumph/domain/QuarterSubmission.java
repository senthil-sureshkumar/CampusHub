package com.triumph.domain;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

@Entity
@Table(name = "quarter_submissions",
        uniqueConstraints = @UniqueConstraint(columnNames = {"society_id", "quarter"}))
@Getter
@Setter
@NoArgsConstructor
public class QuarterSubmission {

    public enum Quarter { Q1, Q2, Q3, Q4 }

    public enum Status { NOT_SUBMITTED, PENDING, APPROVED, REJECTED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "society_id", nullable = false)
    private Society society;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Quarter quarter;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Status status = Status.NOT_SUBMITTED;

    private String fileName;

    private String fileUrl;

    private LocalDateTime uploadedAt;

    private String reviewerName;

    private LocalDateTime reviewedAt;

    @Column(name = "review_comment", columnDefinition = "TEXT")
    private String comment;

    public QuarterSubmission(Society society, Quarter quarter) {
        this.society = society;
        this.quarter = quarter;
    }
}
