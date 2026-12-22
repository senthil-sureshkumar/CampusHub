package com.triumph.domain;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

/** A faculty / staff member enrolled in a club. */
@Entity
@Table(name = "staff_members")
@Getter
@Setter
public class StaffMember extends SocietyOwned<StaffMember> {

    @NotBlank
    @Size(max = 200)
    @Column(name = "staff_name")
    private String staffName;

    @Size(max = 50)
    @Column(name = "staff_id")
    private String staffId;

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
    public void copyFrom(StaffMember s) {
        this.staffName = s.staffName;
        this.staffId = s.staffId;
        this.memberNo = s.memberNo;
        this.mobileNo = s.mobileNo;
        this.college = s.college;
        this.dept = s.dept;
        this.joinDate = s.joinDate;
        this.paidDate = s.paidDate;
        this.endDate = s.endDate;
    }
}
