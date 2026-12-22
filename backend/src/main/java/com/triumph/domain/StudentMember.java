package com.triumph.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

/** A student enrolled in a club. Dates are kept as the DD-MM-YYYY text the importer produces. */
@Entity
@Table(name = "student_members")
@Getter
@Setter
public class StudentMember extends SocietyOwned {

    @Column(name = "student_name")
    private String studentName;

    @Column(name = "student_id")
    private String studentId;

    @Column(name = "member_no")
    private String memberNo;

    @Column(name = "mobile_no")
    private String mobileNo;

    private String college;

    private String dept;

    @Column(name = "join_date")
    private String joinDate;

    @Column(name = "paid_date")
    private String paidDate;

    @Column(name = "end_date")
    private String endDate;
}
