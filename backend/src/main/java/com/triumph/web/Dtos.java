package com.triumph.web;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.triumph.domain.*;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Every request and response body of the API. Entities are never serialised directly:
 * clients cannot set ids or ownership, and a schema change does not leak into the API.
 */
public final class Dtos {

    private Dtos() {}

    private static List<String> keys(String... keys) {
        List<String> out = new ArrayList<>();
        for (String k : keys) if (k != null && !k.isBlank()) out.add(k);
        return out;
    }

    // ── Activities, meetings, grants, achievements ─────────────────────────

    public record ActivityDto(Long id, @NotNull Activity.Category category, @NotBlank @Size(max = 250) String title,
                              @Size(max = 5000) String description, @Size(max = 250) String venue, LocalDate date,
                              @Size(max = 20) String time, @Size(max = 150) String coordinator,
                              @NotNull Activity.Status status, @Size(max = 255) String proofFileName,
                              @Size(max = 36) String proofFileKey) implements EntityDto<Activity> {
        public static ActivityDto of(Activity a) {
            return new ActivityDto(a.getId(), a.getCategory(), a.getTitle(), a.getDescription(), a.getVenue(),
                    a.getDate(), a.getTime(), a.getCoordinator(), a.getStatus(), a.getProofFileName(),
                    a.getProofFileKey());
        }

        @Override public void applyTo(Activity a) {
            a.setCategory(category); a.setTitle(title); a.setDescription(description); a.setVenue(venue);
            a.setDate(date); a.setTime(time); a.setCoordinator(coordinator); a.setStatus(status);
            a.setProofFileName(proofFileName); a.setProofFileKey(blankToNull(proofFileKey));
        }

        @Override public List<String> fileKeys() { return keys(proofFileKey); }
    }

    public record MeetingDto(Long id, @NotBlank @Size(max = 30) String meetingNo, @Size(max = 5000) String description,
                             @Size(max = 250) String venue, LocalDate date, @Size(max = 20) String time,
                             @Size(max = 5000) String agenda) implements EntityDto<Meeting> {
        public static MeetingDto of(Meeting m) {
            return new MeetingDto(m.getId(), m.getMeetingNo(), m.getDescription(), m.getVenue(), m.getDate(),
                    m.getTime(), m.getAgenda());
        }

        @Override public void applyTo(Meeting m) {
            m.setMeetingNo(meetingNo); m.setDescription(description); m.setVenue(venue); m.setDate(date);
            m.setTime(time); m.setAgenda(agenda);
        }
    }

    public record GrantDto(Long id, @NotNull Grant.Type type, @NotBlank @Size(max = 250) String name,
                           LocalDate appliedDate, LocalDate receivedDate, @PositiveOrZero BigDecimal amountInr,
                           @Size(max = 255) String proofFileName, @Size(max = 36) String proofFileKey)
            implements EntityDto<Grant> {
        public static GrantDto of(Grant g) {
            return new GrantDto(g.getId(), g.getType(), g.getName(), g.getAppliedDate(), g.getReceivedDate(),
                    g.getAmountInr(), g.getProofFileName(), g.getProofFileKey());
        }

        @Override public void applyTo(Grant g) {
            g.setType(type); g.setName(name); g.setAppliedDate(appliedDate); g.setReceivedDate(receivedDate);
            g.setAmountInr(amountInr); g.setProofFileName(proofFileName); g.setProofFileKey(blankToNull(proofFileKey));
        }

        @Override public List<String> fileKeys() { return keys(proofFileKey); }
    }

    public record AchievementDto(Long id, @NotBlank @Size(max = 250) String name, @NotNull Achievement.Type type,
                                 LocalDate date, @PositiveOrZero BigDecimal amountInr,
                                 @Size(max = 255) String proofFileName, @Size(max = 36) String proofFileKey)
            implements EntityDto<Achievement> {
        public static AchievementDto of(Achievement a) {
            return new AchievementDto(a.getId(), a.getName(), a.getType(), a.getDate(), a.getAmountInr(),
                    a.getProofFileName(), a.getProofFileKey());
        }

        @Override public void applyTo(Achievement a) {
            a.setName(name); a.setType(type); a.setDate(date); a.setAmountInr(amountInr);
            a.setProofFileName(proofFileName); a.setProofFileKey(blankToNull(proofFileKey));
        }

        @Override public List<String> fileKeys() { return keys(proofFileKey); }
    }

    // ── Members ────────────────────────────────────────────────────────────

    public record StudentMemberDto(Long id, @NotBlank @Size(max = 200) String studentName,
                                   @Size(max = 50) String studentId, @Size(max = 50) String memberNo,
                                   @Size(max = 30) String mobileNo, @Size(max = 250) String college,
                                   @Size(max = 150) String dept, @Size(max = 20) String joinDate,
                                   @Size(max = 20) String paidDate, @Size(max = 20) String endDate)
            implements EntityDto<StudentMember> {
        public static StudentMemberDto of(StudentMember m) {
            return new StudentMemberDto(m.getId(), m.getStudentName(), m.getStudentId(), m.getMemberNo(),
                    m.getMobileNo(), m.getCollege(), m.getDept(), m.getJoinDate(), m.getPaidDate(), m.getEndDate());
        }

        @Override public void applyTo(StudentMember m) {
            m.setStudentName(studentName); m.setStudentId(studentId); m.setMemberNo(memberNo); m.setMobileNo(mobileNo);
            m.setCollege(college); m.setDept(dept); m.setJoinDate(joinDate); m.setPaidDate(paidDate);
            m.setEndDate(endDate);
        }
    }

    public record StaffMemberDto(Long id, @NotBlank @Size(max = 200) String staffName,
                                 @Size(max = 50) String staffId, @Size(max = 50) String memberNo,
                                 @Size(max = 30) String mobileNo, @Size(max = 250) String college,
                                 @Size(max = 150) String dept, @Size(max = 20) String joinDate,
                                 @Size(max = 20) String paidDate, @Size(max = 20) String endDate)
            implements EntityDto<StaffMember> {
        public static StaffMemberDto of(StaffMember m) {
            return new StaffMemberDto(m.getId(), m.getStaffName(), m.getStaffId(), m.getMemberNo(),
                    m.getMobileNo(), m.getCollege(), m.getDept(), m.getJoinDate(), m.getPaidDate(), m.getEndDate());
        }

        @Override public void applyTo(StaffMember m) {
            m.setStaffName(staffName); m.setStaffId(staffId); m.setMemberNo(memberNo); m.setMobileNo(mobileNo);
            m.setCollege(college); m.setDept(dept); m.setJoinDate(joinDate); m.setPaidDate(paidDate);
            m.setEndDate(endDate);
        }
    }

    // ── Minutes of meeting, development activities, records, teams ─────────

    public record MomDto(Long id, @NotBlank @Size(max = 30) String meetingNo, LocalDate date, @Size(max = 20) String time,
                         @Size(max = 100) String venueMode, @Size(max = 150) String host,
                         @Size(max = 5000) String agenda, @Size(max = 5000) String attendees,
                         @Size(max = 5000) String followUp, @Size(max = 5000) String topicOfDiscussion,
                         @Size(max = 5000) String actionItems, @Size(max = 250) String responsibility,
                         LocalDate proposedDate, @Size(max = 50) String completionStatus,
                         @Size(max = 255) String proofFileName, @Size(max = 36) String proofFileKey)
            implements EntityDto<MinutesOfMeeting> {
        public static MomDto of(MinutesOfMeeting m) {
            return new MomDto(m.getId(), m.getMeetingNo(), m.getDate(), m.getTime(), m.getVenueMode(), m.getHost(),
                    m.getAgenda(), m.getAttendees(), m.getFollowUp(), m.getTopicOfDiscussion(), m.getActionItems(),
                    m.getResponsibility(), m.getProposedDate(), m.getCompletionStatus(), m.getProofFileName(),
                    m.getProofFileKey());
        }

        @Override public void applyTo(MinutesOfMeeting m) {
            m.setMeetingNo(meetingNo); m.setDate(date); m.setTime(time); m.setVenueMode(venueMode); m.setHost(host);
            m.setAgenda(agenda); m.setAttendees(attendees); m.setFollowUp(followUp);
            m.setTopicOfDiscussion(topicOfDiscussion); m.setActionItems(actionItems);
            m.setResponsibility(responsibility); m.setProposedDate(proposedDate);
            m.setCompletionStatus(completionStatus); m.setProofFileName(proofFileName);
            m.setProofFileKey(blankToNull(proofFileKey));
        }

        @Override public List<String> fileKeys() { return keys(proofFileKey); }
    }

    public record DevActivityDto(Long id, @NotNull @Size(min = 1, max = 1) String quarter, LocalDate durationFrom,
                                 LocalDate durationTo, LocalDate date, @NotBlank @Size(max = 250) String eventName,
                                 @Size(max = 5000) String objective, @Size(max = 5000) String description,
                                 @Size(max = 5000) String outcome) implements EntityDto<DevelopmentActivity> {
        public static DevActivityDto of(DevelopmentActivity d) {
            return new DevActivityDto(d.getId(), d.getQuarter(), d.getDurationFrom(), d.getDurationTo(), d.getDate(),
                    d.getEventName(), d.getObjective(), d.getDescription(), d.getOutcome());
        }

        @Override public void applyTo(DevelopmentActivity d) {
            d.setQuarter(quarter); d.setDurationFrom(durationFrom); d.setDurationTo(durationTo); d.setDate(date);
            d.setEventName(eventName); d.setObjective(objective); d.setDescription(description); d.setOutcome(outcome);
        }
    }

    public record RecordDto(Long id, @NotNull SocietyRecord.Category category,
                            @NotBlank @Size(max = 20) String academicYear, @NotBlank @Size(max = 255) String fileName,
                            @Size(max = 36) String fileKey, JsonNode parsedData, LocalDateTime uploadedAt)
            implements EntityDto<SocietyRecord> {

        private static final ObjectMapper JSON = new ObjectMapper();
        private static final int MAX_PARSED_CHARS = 2_000_000;

        public static RecordDto of(SocietyRecord r) {
            JsonNode parsed = null;
            if (r.getParsedJson() != null) {
                try {
                    parsed = JSON.readTree(r.getParsedJson());
                } catch (JsonProcessingException ignored) {
                    // a corrupt blob should not break the whole list
                }
            }
            return new RecordDto(r.getId(), r.getCategory(), r.getAcademicYear(), r.getFileName(), r.getFileKey(),
                    parsed, r.getUploadedAt());
        }

        @Override public void applyTo(SocietyRecord r) {
            r.setCategory(category); r.setAcademicYear(academicYear); r.setFileName(fileName);
            r.setFileKey(blankToNull(fileKey));
            String json = parsedData == null || parsedData.isNull() ? null : parsedData.toString();
            if (json != null && json.length() > MAX_PARSED_CHARS) {
                throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Parsed data is too large");
            }
            r.setParsedJson(json);
            if (r.getUploadedAt() == null) r.setUploadedAt(uploadedAt != null ? uploadedAt : LocalDateTime.now());
        }

        @Override public List<String> fileKeys() { return keys(fileKey); }
    }

    public record TeamMemberDto(@NotBlank @Size(min = 1, max = 1) String role, @Size(max = 50) String title,
                                @Size(max = 150) String name, @Size(max = 50) String memberId,
                                @Size(max = 36) String photoKey) {
        public static TeamMemberDto of(TeamMember t) {
            return new TeamMemberDto(t.getRole(), t.getTitle(), t.getName(), t.getMemberId(), t.getPhotoKey());
        }
    }

    // ── Society profile and quarterly reports ──────────────────────────────

    public record SocietyDto(Long id, String name, String acronym, String vision, String mission,
                             String swocStrengths, String swocWeaknesses, String swocOpportunities,
                             String swocChallenges, String establishmentYear, String establishmentProofKey,
                             String establishmentProofName) {
        public static SocietyDto of(Society s) {
            return new SocietyDto(s.getId(), s.getName(), s.getAcronym(), s.getVision(), s.getMission(),
                    s.getSwocStrengths(), s.getSwocWeaknesses(), s.getSwocOpportunities(), s.getSwocChallenges(),
                    s.getEstablishmentYear(), s.getEstablishmentProofKey(), s.getEstablishmentProofName());
        }
    }

    public record ProfileRequest(@Size(max = 5000) String vision, @Size(max = 5000) String mission,
                                 @Size(max = 5000) String swocStrengths, @Size(max = 5000) String swocWeaknesses,
                                 @Size(max = 5000) String swocOpportunities, @Size(max = 5000) String swocChallenges,
                                 @Size(max = 10) String establishmentYear, @Size(max = 36) String establishmentProofKey,
                                 @Size(max = 255) String establishmentProofName) {}

    public record QuarterDto(Long id, QuarterSubmission.Quarter quarter, QuarterSubmission.Status status,
                             String fileName, String fileKey, String fileUrl, LocalDateTime uploadedAt,
                             String reviewerName, LocalDateTime reviewedAt, String comment) {
        public static QuarterDto of(QuarterSubmission q) {
            String key = q.getFileKey();
            return new QuarterDto(q.getId(), q.getQuarter(), q.getStatus(), q.getFileName(), key,
                    key == null ? null : "/api/files/" + key, q.getUploadedAt(), q.getReviewerName(),
                    q.getReviewedAt(), q.getComment());
        }
    }

    public record SubmitRequest(@NotBlank @Size(max = 255) String fileName, @NotBlank @Size(max = 36) String fileKey) {}

    // ── Files ──────────────────────────────────────────────────────────────

    public record FileInfo(String key, String name, String contentType, long size) {}

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s;
    }
}
