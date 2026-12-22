package com.triumph.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "development_activities")
@Getter
@Setter
public class DevelopmentActivity extends SocietyOwned {

    /** "1" to "4". */
    private String quarter;

    @Column(name = "duration_from")
    private LocalDate durationFrom;

    @Column(name = "duration_to")
    private LocalDate durationTo;

    @Column(name = "event_date")
    private LocalDate date;

    @Column(name = "event_name")
    private String eventName;

    @Column(columnDefinition = "TEXT")
    private String objective;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(columnDefinition = "TEXT")
    private String outcome;
}
