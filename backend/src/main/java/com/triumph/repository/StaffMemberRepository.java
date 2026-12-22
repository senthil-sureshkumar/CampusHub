package com.triumph.repository;

import com.triumph.domain.StaffMember;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface StaffMemberRepository extends SocietyOwnedRepository<StaffMember> {

    /** Every staff member with its society loaded, for the admin directory. */
    @Query("select m from StaffMember m join fetch m.society order by m.id")
    List<StaffMember> findAllWithSociety();
}
