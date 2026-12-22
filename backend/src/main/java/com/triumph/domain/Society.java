package com.triumph.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "societies")
@Getter
@Setter
@NoArgsConstructor
public class Society {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String acronym;

    private String logo;

    @Column(columnDefinition = "TEXT")
    private String vision;

    @Column(columnDefinition = "TEXT")
    private String mission;

    @Column(name = "swoc_strengths", columnDefinition = "TEXT")
    private String swocStrengths;

    @Column(name = "swoc_weaknesses", columnDefinition = "TEXT")
    private String swocWeaknesses;

    @Column(name = "swoc_opportunities", columnDefinition = "TEXT")
    private String swocOpportunities;

    @Column(name = "swoc_challenges", columnDefinition = "TEXT")
    private String swocChallenges;

    @Column(name = "establishment_year")
    private String establishmentYear;

    @Column(name = "establishment_proof_key")
    private String establishmentProofKey;

    @Column(name = "establishment_proof_name")
    private String establishmentProofName;

    @Enumerated(EnumType.STRING)
    @Column(name = "establishment_review_status", nullable = false)
    private ReviewStatus establishmentReviewStatus = ReviewStatus.PENDING;

    @Column(name = "establishment_review_remarks", length = 1000)
    private String establishmentReviewRemarks;

    @Column(name = "establishment_reviewed_at")
    private java.time.LocalDateTime establishmentReviewedAt;

    public Society(String name, String acronym, String logo) {
        this.name = name;
        this.acronym = acronym;
        this.logo = logo;
    }
}
