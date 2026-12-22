package com.triumph.domain;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "activities")
@Getter
@Setter
public class Activity extends SocietyOwned<Activity> {

    public enum Category { EVENT, WORKSHOP, WEBINAR, SYMPOSIUM }

    public enum Status { UPCOMING, COMPLETED, CANCELLED }

    @NotNull
    @Enumerated(EnumType.STRING)
    private Category category;

    @NotBlank
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    private String venue;

    @Column(name = "event_date")
    private LocalDate date;

    @Column(name = "event_time")
    private String time;

    private String coordinator;

    @NotNull
    @Enumerated(EnumType.STRING)
    private Status status;

    @Column(name = "proof_file_name")
    private String proofFileName;

    @Override
    public void copyFrom(Activity s) {
        this.category = s.category;
        this.title = s.title;
        this.description = s.description;
        this.venue = s.venue;
        this.date = s.date;
        this.time = s.time;
        this.coordinator = s.coordinator;
        this.status = s.status;
        this.proofFileName = s.proofFileName;
    }
}
