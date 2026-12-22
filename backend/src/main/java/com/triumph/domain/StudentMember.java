package com.triumph.domain;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

/** A student enrolled in a club. Dates are kept as the DD-MM-YYYY text the importer produces. */
@Entity
@Table(name = "student_members")
@Getter
@Setter
public class StudentMember extends SocietyOwned<StudentMember> {

    @NotBlank
    @Size(max = 200)
    @Column(name = "student_name")
    private String studentName;

    @Size(max = 50)
    @Column(name = "student_id")
    private String studentId;

    @Size(max = 50)
    @Column(name = "member_no")
    private String memberNo;

    @Size(max = 30)
    @Column(name = "mobile_no")
    private String mobileNo;

    @Size(max = 250)
    private String college;

    @Size(max = 150)
    private String dept;

    @Size(max = 20)
    @Column(name = "join_date")
    private String joinDate;

    @Size(max = 20)
    @Column(name = "paid_date")
    private String paidDate;

    @Size(max = 20)
    @Column(name = "end_date")
    private String endDate;

    @Override
    public void copyFrom(StudentMember s) {
        this.studentName = s.studentName;
        this.studentId = s.studentId;
        this.memberNo = s.memberNo;
        this.mobileNo = s.mobileNo;
        this.college = s.college;
        this.dept = s.dept;
        this.joinDate = s.joinDate;
        this.paidDate = s.paidDate;
        this.endDate = s.endDate;
    }
}
