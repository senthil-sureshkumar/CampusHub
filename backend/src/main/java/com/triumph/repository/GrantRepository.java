package com.triumph.repository;

import com.triumph.domain.Grant;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;

public interface GrantRepository extends SocietyOwnedRepository<Grant> {

    long countBySocietyIdAndType(Long societyId, Grant.Type type);

    @Query("select coalesce(sum(g.amountInr), 0) from Grant g where g.society.id = :societyId and g.type = :type")
    BigDecimal sumAmount(@Param("societyId") Long societyId, @Param("type") Grant.Type type);
}
