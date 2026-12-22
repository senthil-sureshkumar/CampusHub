package com.triumph.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

/** Metadata of an uploaded file; the bytes live in the storage directory under the same id. */
@Entity
@Table(name = "stored_files")
@Getter
@Setter
public class StoredFile {

    /** Random UUID, also the on-disk file name and the public handle clients use. */
    @Id
    private String id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "society_id", nullable = false)
    private Society society;

    @Column(name = "original_name")
    private String originalName;

    @Column(name = "content_type")
    private String contentType;

    @Column(name = "size_bytes")
    private long sizeBytes;

    @Column(name = "created_at")
    private LocalDateTime createdAt;
}
