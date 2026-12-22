package com.triumph.storage;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.sql.Timestamp;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

/**
 * Deletes uploads that nothing refers to any more: a proof that was replaced, a record that was
 * deleted, or an upload the user abandoned. Files younger than the grace period are kept so an
 * upload that has not been saved into a form yet is not pulled out from under the user.
 */
@Component
public class OrphanFileCleaner {

    private static final Logger log = LoggerFactory.getLogger(OrphanFileCleaner.class);

    /** Every column that holds a file key, as {table, column}. Add new ones here. */
    private static final String[][] REFERENCES = {
            {"activities", "proof_file_key"}, {"grants", "proof_file_key"}, {"achievements", "proof_file_key"},
            {"minutes_of_meeting", "proof_file_key"}, {"society_records", "file_key"},
            {"quarter_submissions", "file_key"}, {"team_members", "photo_key"},
            {"societies", "establishment_proof_key"},
    };

    private final JdbcTemplate jdbc;
    private final FileStorageService storage;

    public OrphanFileCleaner(JdbcTemplate jdbc, FileStorageService storage) {
        this.jdbc = jdbc;
        this.storage = storage;
    }

    @Scheduled(cron = "${app.upload-cleanup-cron:0 30 3 * * *}")
    public void scheduled() {
        purge(Duration.ofHours(24));
    }

    /** Removes unreferenced files older than {@code minAge}; returns how many were deleted. */
    public int purge(Duration minAge) {
        Timestamp cutoff = Timestamp.valueOf(LocalDateTime.now().minus(minAge));
        String referenced = Arrays.stream(REFERENCES)
                .map(r -> "select " + r[1] + " from " + r[0] + " where " + r[1] + " is not null")
                .collect(Collectors.joining(" union "));
        List<String> orphans = jdbc.queryForList(
                "select id from stored_files where created_at <= ? and id not in (" + referenced + ")",
                String.class, cutoff);
        orphans.forEach(storage::delete);
        if (!orphans.isEmpty()) log.info("Removed {} unreferenced uploaded file(s)", orphans.size());
        return orphans.size();
    }
}
