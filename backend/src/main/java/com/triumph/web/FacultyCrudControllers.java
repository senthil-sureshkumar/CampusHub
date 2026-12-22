package com.triumph.web;

import com.triumph.domain.Achievement;
import com.triumph.domain.Activity;
import com.triumph.domain.Grant;
import com.triumph.domain.Meeting;
import com.triumph.repository.AchievementRepository;
import com.triumph.repository.ActivityRepository;
import com.triumph.repository.GrantRepository;
import com.triumph.repository.MeetingRepository;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Concrete faculty endpoints; all behaviour lives in {@link SocietyCrudController}. */
public final class FacultyCrudControllers {

    private FacultyCrudControllers() {}

    @RestController
    @RequestMapping("/api/faculty/activities")
    public static class Activities extends SocietyCrudController<Activity> {
        private final ActivityRepository repo;

        public Activities(ActivityRepository repo) { this.repo = repo; }

        @Override protected ActivityRepository repo() { return repo; }
        @Override protected Activity newEntity() { return new Activity(); }
    }

    @RestController
    @RequestMapping("/api/faculty/meetings")
    public static class Meetings extends SocietyCrudController<Meeting> {
        private final MeetingRepository repo;

        public Meetings(MeetingRepository repo) { this.repo = repo; }

        @Override protected MeetingRepository repo() { return repo; }
        @Override protected Meeting newEntity() { return new Meeting(); }
    }

    @RestController
    @RequestMapping("/api/faculty/grants")
    public static class Grants extends SocietyCrudController<Grant> {
        private final GrantRepository repo;

        public Grants(GrantRepository repo) { this.repo = repo; }

        @Override protected GrantRepository repo() { return repo; }
        @Override protected Grant newEntity() { return new Grant(); }
    }

    @RestController
    @RequestMapping("/api/faculty/achievements")
    public static class Achievements extends SocietyCrudController<Achievement> {
        private final AchievementRepository repo;

        public Achievements(AchievementRepository repo) { this.repo = repo; }

        @Override protected AchievementRepository repo() { return repo; }
        @Override protected Achievement newEntity() { return new Achievement(); }
    }
}
