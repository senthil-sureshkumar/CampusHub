package com.triumph.web;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.triumph.domain.*;
import com.triumph.repository.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.function.Function;

/**
 * The administrator's cross-society view of what faculty have recorded, with the verify / reject
 * decision for each item. Faculty edits send an item back to PENDING (see {@link Reviewable}).
 */
@RestController
@RequestMapping("/api/admin")
public class AdminReviewController {

    /** One row in a verification queue. Fields that do not apply to a kind are null. */
    public record ReviewItem(Long id, Long societyId, String title, String description, String type, LocalDate date,
                             BigDecimal amountInr, String academicYear, Integer memberCount, String fileKey,
                             String fileName, ReviewStatus status, String remarks, LocalDateTime reviewedAt) {
    }

    public record Decision(@NotNull ReviewStatus status, @Size(max = 1000) String remarks) {
    }

    private final SocietyRepository societies;
    private final AchievementRepository achievements;
    private final GrantRepository grants;
    private final DevelopmentActivityRepository devActivities;
    private final SocietyRecordRepository records;
    private final ObjectMapper json;

    public AdminReviewController(SocietyRepository societies, AchievementRepository achievements,
                                 GrantRepository grants, DevelopmentActivityRepository devActivities,
                                 SocietyRecordRepository records, ObjectMapper json) {
        this.societies = societies;
        this.achievements = achievements;
        this.grants = grants;
        this.devActivities = devActivities;
        this.records = records;
        this.json = json;
    }

    @GetMapping("/achievements")
    @Transactional(readOnly = true)
    public List<ReviewItem> achievements() {
        return achievements.findAll(Sort.by("id")).stream().map(this::item).toList();
    }

    @GetMapping("/grants")
    @Transactional(readOnly = true)
    public List<ReviewItem> grants(@RequestParam Grant.Type type) {
        return grants.findAll(Sort.by("id")).stream().filter(g -> g.getType() == type).map(this::item).toList();
    }

    @GetMapping("/development-activities")
    @Transactional(readOnly = true)
    public List<ReviewItem> developmentActivities() {
        return devActivities.findAll(Sort.by("id")).stream().map(this::item).toList();
    }

    /** MAGIC or SCOPE team sheets, with the number of members found in each uploaded file. */
    @GetMapping("/member-reports")
    @Transactional(readOnly = true)
    public List<ReviewItem> memberReports(@RequestParam SocietyRecord.Category category) {
        if (category != SocietyRecord.Category.MAGIC_MEMBERS && category != SocietyRecord.Category.SCOPE_MEMBERS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category must be MAGIC_MEMBERS or SCOPE_MEMBERS");
        }
        return records.findAll(Sort.by("id")).stream().filter(r -> r.getCategory() == category).map(this::item).toList();
    }

    /** One row per society that has stated an establishment year. */
    @GetMapping("/establishment")
    public List<ReviewItem> establishment() {
        return societies.findAll(Sort.by("id")).stream()
                .filter(s -> s.getEstablishmentYear() != null && !s.getEstablishmentYear().isBlank())
                .map(this::item).toList();
    }

    @PostMapping("/reviews/achievements/{id}")
    @Transactional
    public ReviewItem reviewAchievement(@PathVariable Long id, @Valid @RequestBody Decision d) {
        return decide(achievements.findById(id), d, this::item);
    }

    @PostMapping("/reviews/grants/{id}")
    @Transactional
    public ReviewItem reviewGrant(@PathVariable Long id, @Valid @RequestBody Decision d) {
        return decide(grants.findById(id), d, this::item);
    }

    @PostMapping("/reviews/development-activities/{id}")
    @Transactional
    public ReviewItem reviewDevelopmentActivity(@PathVariable Long id, @Valid @RequestBody Decision d) {
        return decide(devActivities.findById(id), d, this::item);
    }

    @PostMapping("/reviews/member-reports/{id}")
    @Transactional
    public ReviewItem reviewMemberReport(@PathVariable Long id, @Valid @RequestBody Decision d) {
        return decide(records.findById(id).filter(r -> r.getCategory() == SocietyRecord.Category.MAGIC_MEMBERS
                        || r.getCategory() == SocietyRecord.Category.SCOPE_MEMBERS), d,
                this::item);
    }

    /** The id is the society's id: establishment is one fact per society. */
    @PostMapping("/reviews/establishment/{id}")
    @Transactional
    public ReviewItem reviewEstablishment(@PathVariable Long id, @Valid @RequestBody Decision d) {
        Society s = societies.findById(id).filter(x -> x.getEstablishmentYear() != null && !x.getEstablishmentYear().isBlank())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Not found"));
        check(d);
        s.setEstablishmentReviewStatus(d.status());
        s.setEstablishmentReviewRemarks(d.remarks());
        s.setEstablishmentReviewedAt(LocalDateTime.now());
        return item(societies.save(s));
    }

    private ReviewItem item(Achievement a) {
        return new ReviewItem(a.getId(), a.getSociety().getId(), a.getName(), null,
                a.getType() == null ? null : a.getType().name(), a.getDate(), a.getAmountInr(), null, null,
                a.getProofFileKey(), a.getProofFileName(), a.getReviewStatus(), a.getReviewRemarks(), a.getReviewedAt());
    }

    private ReviewItem item(Grant g) {
        LocalDate date = g.getType() == Grant.Type.APPLIED ? g.getAppliedDate() : g.getReceivedDate();
        return new ReviewItem(g.getId(), g.getSociety().getId(), g.getName(), null, g.getType().name(), date,
                g.getAmountInr(), null, null, g.getProofFileKey(), g.getProofFileName(), g.getReviewStatus(),
                g.getReviewRemarks(), g.getReviewedAt());
    }

    private ReviewItem item(DevelopmentActivity d) {
        return new ReviewItem(d.getId(), d.getSociety().getId(), d.getEventName(), d.getObjective(),
                d.getQuarter() == null ? null : "Q" + d.getQuarter(), d.getDate(), null, academicYear(d.getDate()),
                null, null, null, d.getReviewStatus(), d.getReviewRemarks(), d.getReviewedAt());
    }

    private ReviewItem item(SocietyRecord r) {
        return new ReviewItem(r.getId(), r.getSociety().getId(), r.getFileName(), null, r.getCategory().name(),
                r.getUploadedAt() == null ? null : r.getUploadedAt().toLocalDate(), null, r.getAcademicYear(),
                memberCount(r.getParsedJson()), r.getFileKey(), r.getFileName(), r.getReviewStatus(),
                r.getReviewRemarks(), r.getReviewedAt());
    }

    private ReviewItem item(Society s) {
        return new ReviewItem(s.getId(), s.getId(), s.getName(), null, null, null, null, s.getEstablishmentYear(),
                null, s.getEstablishmentProofKey(), s.getEstablishmentProofName(), s.getEstablishmentReviewStatus(),
                s.getEstablishmentReviewRemarks(), s.getEstablishmentReviewedAt());
    }

    private <T extends Reviewable> ReviewItem decide(java.util.Optional<T> found, Decision d, Function<T, ReviewItem> view) {
        check(d);
        T item = found.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Not found"));
        item.review(d.status(), d.remarks());
        return view.apply(item);
    }

    private static void check(Decision d) {
        if (d.status() == ReviewStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Status must be VERIFIED or REJECTED");
        }
    }

    /** Rows in an uploaded sheet, not counting its header row. */
    private Integer memberCount(String parsedJson) {
        if (parsedJson == null || parsedJson.isBlank()) return 0;
        try {
            JsonNode rows = json.readTree(parsedJson);
            return rows.isArray() ? Math.max(rows.size() - 1, 0) : 0;
        } catch (Exception e) {
            return 0;
        }
    }

    /** College years run June to May: 2026-08-01 belongs to "2026-27". */
    static String academicYear(LocalDate date) {
        if (date == null) return null;
        int start = date.getMonthValue() >= 6 ? date.getYear() : date.getYear() - 1;
        return start + "-" + String.format("%02d", (start + 1) % 100);
    }
}
