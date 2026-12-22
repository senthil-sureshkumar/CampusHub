package com.triumph.repository;

import com.triumph.domain.StoredFile;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface StoredFileRepository extends JpaRepository<StoredFile, String> {

    Optional<StoredFile> findByIdAndSocietyId(String id, Long societyId);
}
