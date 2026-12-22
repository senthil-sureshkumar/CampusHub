package com.triumph.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "activities")
@Getter
@Setter
public class Activity extends SocietyOwned {

    public enum Category { EVENT, WORKSHOP, WEBINAR, SYMPOSIUM }

    public enum Status { UPCOMING, COMPLETED, CANCELLED }

    @Enumerated(EnumType.STRING)
    private Category category;

    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    private String venue;

    @Column(name = "event_date")
    private LocalDate date;

    @Column(name = "event_time")
    private String time;

    private String coordinator;

    @Enumerated(EnumType.STRING)
    private Status status;

    @Column(name = "proof_file_name")
    private String proofFileName;

    @Column(name = "proof_file_key")
    private String proofFileKey;
}
