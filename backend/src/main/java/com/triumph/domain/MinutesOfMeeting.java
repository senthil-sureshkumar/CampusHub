package com.triumph.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "minutes_of_meeting")
@Getter
@Setter
public class MinutesOfMeeting extends SocietyOwned {

    @Column(name = "meeting_no")
    private String meetingNo;

    @Column(name = "mom_date")
    private LocalDate date;

    @Column(name = "mom_time")
    private String time;

    @Column(name = "venue_mode")
    private String venueMode;

    private String host;

    @Column(columnDefinition = "TEXT")
    private String agenda;

    @Column(columnDefinition = "TEXT")
    private String attendees;

    @Column(name = "follow_up", columnDefinition = "TEXT")
    private String followUp;

    @Column(name = "topic", columnDefinition = "TEXT")
    private String topicOfDiscussion;

    @Column(name = "action_items", columnDefinition = "TEXT")
    private String actionItems;

    private String responsibility;

    @Column(name = "proposed_date")
    private LocalDate proposedDate;

    @Column(name = "completion_status")
    private String completionStatus;

    @Column(name = "proof_file_key")
    private String proofFileKey;

    @Column(name = "proof_file_name")
    private String proofFileName;
}
