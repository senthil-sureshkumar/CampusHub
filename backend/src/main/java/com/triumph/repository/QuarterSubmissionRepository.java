package com.triumph.repository;

import com.triumph.domain.QuarterSubmission;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface QuarterSubmissionRepository extends JpaRepository<QuarterSubmission, Long> {

    List<QuarterSubmission> findBySocietyIdOrderByQuarter(Long societyId);

    Optional<QuarterSubmission> findBySocietyIdAndQuarter(Long societyId, QuarterSubmission.Quarter quarter);

    long countByStatus(QuarterSubmission.Status status);
}
