package com.triumph.domain;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "meetings")
@Getter
@Setter
public class Meeting extends SocietyOwned<Meeting> {

    @NotBlank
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

    @Override
    public void copyFrom(Meeting s) {
        this.meetingNo = s.meetingNo;
        this.description = s.description;
        this.venue = s.venue;
        this.date = s.date;
        this.time = s.time;
        this.agenda = s.agenda;
    }
}
