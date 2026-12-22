package com.triumph.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.repository.NoRepositoryBean;

import java.util.List;
import java.util.Optional;

/** Shared query methods for every entity that belongs to a society. */
@NoRepositoryBean
public interface SocietyOwnedRepository<T> extends JpaRepository<T, Long> {

    List<T> findBySocietyId(Long societyId);

    Optional<T> findByIdAndSocietyId(Long id, Long societyId);

    long countBySocietyId(Long societyId);

    /** Removes every row of this society; call inside a transaction. */
    long deleteBySocietyId(Long societyId);
}
