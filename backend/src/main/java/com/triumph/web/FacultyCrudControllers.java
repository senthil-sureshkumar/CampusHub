package com.triumph.web;

import com.triumph.domain.*;
import com.triumph.repository.*;
import com.triumph.web.Dtos.*;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Concrete faculty endpoints; all behaviour lives in {@link SocietyCrudController}. */
public final class FacultyCrudControllers {

    private FacultyCrudControllers() {}

    @RestController
    @RequestMapping("/api/faculty/activities")
    public static class Activities extends SocietyCrudController<Activity, ActivityDto> {
        private final ActivityRepository repo;
        public Activities(ActivityRepository repo) { this.repo = repo; }
        @Override protected ActivityRepository repo() { return repo; }
        @Override protected Activity newEntity() { return new Activity(); }
        @Override protected ActivityDto toDto(Activity e) { return ActivityDto.of(e); }
    }

    @RestController
    @RequestMapping("/api/faculty/meetings")
    public static class Meetings extends SocietyCrudController<Meeting, MeetingDto> {
        private final MeetingRepository repo;
        public Meetings(MeetingRepository repo) { this.repo = repo; }
        @Override protected MeetingRepository repo() { return repo; }
        @Override protected Meeting newEntity() { return new Meeting(); }
        @Override protected MeetingDto toDto(Meeting e) { return MeetingDto.of(e); }
    }

    @RestController
    @RequestMapping("/api/faculty/grants")
    public static class Grants extends SocietyCrudController<Grant, GrantDto> {
        private final GrantRepository repo;
        public Grants(GrantRepository repo) { this.repo = repo; }
        @Override protected GrantRepository repo() { return repo; }
        @Override protected Grant newEntity() { return new Grant(); }
        @Override protected GrantDto toDto(Grant e) { return GrantDto.of(e); }
    }

    @RestController
    @RequestMapping("/api/faculty/achievements")
    public static class Achievements extends SocietyCrudController<Achievement, AchievementDto> {
        private final AchievementRepository repo;
        public Achievements(AchievementRepository repo) { this.repo = repo; }
        @Override protected AchievementRepository repo() { return repo; }
        @Override protected Achievement newEntity() { return new Achievement(); }
        @Override protected AchievementDto toDto(Achievement e) { return AchievementDto.of(e); }
    }

    @RestController
    @RequestMapping("/api/faculty/mom")
    public static class Moms extends SocietyCrudController<MinutesOfMeeting, MomDto> {
        private final MinutesOfMeetingRepository repo;
        public Moms(MinutesOfMeetingRepository repo) { this.repo = repo; }
        @Override protected MinutesOfMeetingRepository repo() { return repo; }
        @Override protected MinutesOfMeeting newEntity() { return new MinutesOfMeeting(); }
        @Override protected MomDto toDto(MinutesOfMeeting e) { return MomDto.of(e); }
    }

    @RestController
    @RequestMapping("/api/faculty/development-activities")
    public static class DevActivities extends SocietyCrudController<DevelopmentActivity, DevActivityDto> {
        private final DevelopmentActivityRepository repo;
        public DevActivities(DevelopmentActivityRepository repo) { this.repo = repo; }
        @Override protected DevelopmentActivityRepository repo() { return repo; }
        @Override protected DevelopmentActivity newEntity() { return new DevelopmentActivity(); }
        @Override protected DevActivityDto toDto(DevelopmentActivity e) { return DevActivityDto.of(e); }
    }

    @RestController
    @RequestMapping("/api/faculty/records")
    public static class Records extends SocietyCrudController<SocietyRecord, RecordDto> {
        private final SocietyRecordRepository repo;
        public Records(SocietyRecordRepository repo) { this.repo = repo; }
        @Override protected SocietyRecordRepository repo() { return repo; }
        @Override protected SocietyRecord newEntity() { return new SocietyRecord(); }
        @Override protected RecordDto toDto(SocietyRecord e) { return RecordDto.of(e); }
    }
}
