package com.triumph.repository;

import com.triumph.domain.TeamMember;

import java.util.List;

public interface TeamMemberRepository extends SocietyOwnedRepository<TeamMember> {

    List<TeamMember> findBySocietyIdAndTeamOrderById(Long societyId, TeamMember.Team team);

    long deleteBySocietyIdAndTeam(Long societyId, TeamMember.Team team);
}
