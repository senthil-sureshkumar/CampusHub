package com.triumph.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

/**
 * A society record the administrator verifies. Any edit by the faculty member sends it back
 * to {@link ReviewStatus#PENDING}, so an approved record can never be changed afterwards
 * without being looked at again.
 */
@MappedSuperclass
@Getter
@Setter
public abstract class Reviewable extends SocietyOwned {

    @Enumerated(EnumType.STRING)
    @Column(name = "review_status", nullable = false)
    private ReviewStatus reviewStatus = ReviewStatus.PENDING;

    @Column(name = "review_remarks", length = 1000)
    private String reviewRemarks;

    @Column(name = "reviewed_at")
    private LocalDateTime reviewedAt;

    public void resetReview() {
        reviewStatus = ReviewStatus.PENDING;
        reviewRemarks = null;
        reviewedAt = null;
    }

    public void review(ReviewStatus status, String remarks) {
        reviewStatus = status;
        reviewRemarks = remarks;
        reviewedAt = LocalDateTime.now();
    }
}
