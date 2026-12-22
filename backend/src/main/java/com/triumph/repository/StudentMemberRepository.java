package com.triumph.repository;

import com.triumph.domain.StudentMember;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface StudentMemberRepository extends SocietyOwnedRepository<StudentMember> {

    /** Every student with its society loaded, for the admin directory. */
    @Query("select m from StudentMember m join fetch m.society order by m.id")
    List<StudentMember> findAllWithSociety();
}
