package com.triumph.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "meetings")
@Getter
@Setter
public class Meeting extends SocietyOwned {

    @Column(name = "meeting_no")
    private String meetingNo;

    @Column(columnDefinition = "TEXT")
    private String description;

    private String venue;

    @Column(name = "meeting_date")
    private LocalDate date;

    @Column(name = "meeting_time")
    private String time;

    @Column(columnDefinition = "TEXT")
    private String agenda;
}
