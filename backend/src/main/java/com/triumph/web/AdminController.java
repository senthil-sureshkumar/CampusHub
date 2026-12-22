package com.triumph.web;

import com.triumph.domain.Activity;
import com.triumph.domain.Grant;
import com.triumph.web.Dtos.QuarterDto;
import com.triumph.web.Dtos.SocietyDto;
import com.triumph.web.Dtos.StaffMemberDto;
import com.triumph.web.Dtos.StudentMemberDto;
import com.triumph.domain.QuarterSubmission;
import com.triumph.domain.QuarterSubmission.Quarter;
import com.triumph.domain.QuarterSubmission.Status;
import com.triumph.domain.Society;
import com.triumph.repository.*;
import com.triumph.security.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Admin-only endpoints: society overview, dashboard stats and quarterly review. */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    public record ReviewRequest(@NotNull Status status, String comment) {}

    public record SocietySummary(Long id, String name, String acronym, long activities, long upcomingActivities,
                                 long completedActivities, long meetings, long grantsApplied, long grantsReceived,
                                 BigDecimal grantReceivedAmount, long achievements, long studentMembers,
                                 long staffMembers) {}

    public record Stats(long societies, long activities, long grants, long achievements, long pendingReviews) {}

    private final CurrentUser currentUser;
    private final SocietyRepository societies;
    private final ActivityRepository activities;
    private final MeetingRepository meetings;
    private final GrantRepository grants;
    private final AchievementRepository achievements;
    private final QuarterSubmissionRepository submissions;
    private final StudentMemberRepository students;
    private final StaffMemberRepository staff;

    public AdminController(CurrentUser currentUser, SocietyRepository societies, ActivityRepository activities,
                           MeetingRepository meetings, GrantRepository grants,
                           AchievementRepository achievements, QuarterSubmissionRepository submissions,
                           StudentMemberRepository students, StaffMemberRepository staff) {
        this.currentUser = currentUser;
        this.societies = societies;
        this.activities = activities;
        this.meetings = meetings;
        this.grants = grants;
        this.achievements = achievements;
        this.submissions = submissions;
        this.students = students;
        this.staff = staff;
    }

    @GetMapping("/stats")
    public Stats stats() {
        return new Stats(societies.count(), activities.count(), grants.count(), achievements.count(),
                submissions.countByStatus(Status.PENDING));
    }

    @GetMapping("/societies")
    public List<SocietySummary> listSocieties() {
        return societies.findAll().stream().map(this::summarize).toList();
    }

    @GetMapping("/societies/{id}")
    public SocietyDto society(@PathVariable Long id) {
        return SocietyDto.of(find(id));
    }

    /** Student directory across all societies, grouped by society id. */
    @GetMapping("/student-members")
    public Map<Long, List<StudentMemberDto>> studentDirectory() {
        return students.findAllWithSociety().stream()
                .collect(Collectors.groupingBy(m -> m.getSociety().getId(), LinkedHashMap::new,
                        Collectors.mapping(StudentMemberDto::of, Collectors.toList())));
    }

    /** Staff directory across all societies, grouped by society id. */
    @GetMapping("/staff-members")
    public Map<Long, List<StaffMemberDto>> staffDirectory() {
        return staff.findAllWithSociety().stream()
                .collect(Collectors.groupingBy(m -> m.getSociety().getId(), LinkedHashMap::new,
                        Collectors.mapping(StaffMemberDto::of, Collectors.toList())));
    }

    @GetMapping("/societies/{id}/quarters")
    public List<QuarterDto> quarters(@PathVariable Long id) {
        find(id);
        return submissions.findBySocietyIdOrderByQuarter(id).stream().map(QuarterDto::of).toList();
    }

    @PostMapping("/societies/{id}/quarters/{quarter}/review")
    public QuarterDto review(@PathVariable Long id, @PathVariable Quarter quarter,
                                    @Valid @RequestBody ReviewRequest req) {
        if (req.status() != Status.APPROVED && req.status() != Status.REJECTED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status must be APPROVED or REJECTED");
        }
        find(id);
        QuarterSubmission s = submissions.findBySocietyIdAndQuarter(id, quarter)
                .filter(q -> q.getStatus() == Status.PENDING)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.CONFLICT,
                        "Only a pending submission can be reviewed"));
        s.setStatus(req.status());
        s.setComment(req.comment());
        s.setReviewerName(currentUser.get().getName());
        s.setReviewedAt(LocalDateTime.now());
        return QuarterDto.of(submissions.save(s));
    }

    private SocietySummary summarize(Society s) {
        Long id = s.getId();
        return new SocietySummary(id, s.getName(), s.getAcronym(),
                activities.countBySocietyId(id),
                activities.countBySocietyIdAndStatus(id, Activity.Status.UPCOMING),
                activities.countBySocietyIdAndStatus(id, Activity.Status.COMPLETED),
                meetings.countBySocietyId(id),
                grants.countBySocietyIdAndType(id, Grant.Type.APPLIED),
                grants.countBySocietyIdAndType(id, Grant.Type.RECEIVED),
                grants.sumAmount(id, Grant.Type.RECEIVED),
                achievements.countBySocietyId(id),
                students.countBySocietyId(id),
                staff.countBySocietyId(id));
    }

    private Society find(Long id) {
        return societies.findById(id).orElseThrow(AdminController::notFound);
    }

    private static ResponseStatusException notFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "Society not found");
    }
}
