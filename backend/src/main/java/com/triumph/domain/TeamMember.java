package com.triumph.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

/** One seat (role) of a society's MAGIC (student) or SCOPE (faculty) team. */
@Entity
@Table(name = "team_members")
@Getter
@Setter
public class TeamMember extends SocietyOwned {

    public enum Team { MAGIC, SCOPE }

    @Enumerated(EnumType.STRING)
    private Team team;

    /** Single-letter seat, for example "M" for the MAGIC mastermind. */
    private String role;

    private String title;

    private String name;

    @Column(name = "member_id")
    private String memberId;

    @Column(name = "photo_key")
    private String photoKey;
}
