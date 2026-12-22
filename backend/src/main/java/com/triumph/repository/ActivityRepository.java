package com.triumph.repository;

import com.triumph.domain.Activity;

public interface ActivityRepository extends SocietyOwnedRepository<Activity> {

    long countBySocietyIdAndStatus(Long societyId, Activity.Status status);
}
