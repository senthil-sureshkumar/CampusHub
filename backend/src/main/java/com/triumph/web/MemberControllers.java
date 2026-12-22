package com.triumph.web;

import com.triumph.domain.StaffMember;
import com.triumph.domain.StudentMember;
import com.triumph.repository.StaffMemberRepository;
import com.triumph.repository.StudentMemberRepository;
import com.triumph.web.Dtos.StaffMemberDto;
import com.triumph.web.Dtos.StudentMemberDto;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Faculty endpoints for a club's student and staff member lists. */
public final class MemberControllers {

    private MemberControllers() {}

    @RestController
    @RequestMapping("/api/faculty/student-members")
    public static class Students extends MemberCrudController<StudentMember, StudentMemberDto> {
        private final StudentMemberRepository repo;
        public Students(StudentMemberRepository repo) { this.repo = repo; }
        @Override protected StudentMemberRepository repo() { return repo; }
        @Override protected StudentMember newEntity() { return new StudentMember(); }
        @Override protected StudentMemberDto toDto(StudentMember e) { return StudentMemberDto.of(e); }
    }

    @RestController
    @RequestMapping("/api/faculty/staff-members")
    public static class Staff extends MemberCrudController<StaffMember, StaffMemberDto> {
        private final StaffMemberRepository repo;
        public Staff(StaffMemberRepository repo) { this.repo = repo; }
        @Override protected StaffMemberRepository repo() { return repo; }
        @Override protected StaffMember newEntity() { return new StaffMember(); }
        @Override protected StaffMemberDto toDto(StaffMember e) { return StaffMemberDto.of(e); }
    }
}
