package com.triumph.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

/** An uploaded yearly data file (student list, staff list, SCOPE or MAGIC team sheet). */
@Entity
@Table(name = "society_records")
@Getter
@Setter
public class SocietyRecord extends SocietyOwned {

    public enum Category { STUDENT_DATA, STAFF_DATA, SCOPE_MEMBERS, MAGIC_MEMBERS }

    @Enumerated(EnumType.STRING)
    private Category category;

    @Column(name = "academic_year")
    private String academicYear;

    @Column(name = "file_name")
    private String fileName;

    @Column(name = "file_key")
    private String fileKey;

    /** The parsed rows as JSON, kept so the record can be previewed without re-reading the file. */
    @Column(name = "parsed_json", columnDefinition = "TEXT")
    private String parsedJson;

    @Column(name = "uploaded_at")
    private LocalDateTime uploadedAt;
}
