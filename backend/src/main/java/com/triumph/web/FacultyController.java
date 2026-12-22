package com.triumph.web;

import com.triumph.domain.QuarterSubmission;
import com.triumph.domain.QuarterSubmission.Quarter;
import com.triumph.domain.QuarterSubmission.Status;
import com.triumph.domain.Society;
import com.triumph.repository.QuarterSubmissionRepository;
import com.triumph.repository.SocietyRepository;
import com.triumph.security.CurrentUser;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

/** Faculty-only endpoints for the society profile and quarterly submissions. */
@RestController
@RequestMapping("/api/faculty")
public class FacultyController {

    public record ProfileRequest(String vision, String mission, String swocStrengths, String swocWeaknesses,
                                 String swocOpportunities, String swocChallenges, String establishmentYear) {}

    public record SubmitRequest(@NotBlank String fileName, @NotBlank String fileUrl) {}

    private final CurrentUser currentUser;
    private final SocietyRepository societies;
    private final QuarterSubmissionRepository submissions;

    public FacultyController(CurrentUser currentUser, SocietyRepository societies,
                             QuarterSubmissionRepository submissions) {
        this.currentUser = currentUser;
        this.societies = societies;
        this.submissions = submissions;
    }

    @GetMapping("/society")
    public Society society() {
        return currentUser.society();
    }

    @PutMapping("/society")
    public Society updateProfile(@Valid @RequestBody ProfileRequest req) {
        Society society = societies.findById(currentUser.society().getId()).orElseThrow();
        society.setVision(req.vision());
        society.setMission(req.mission());
        society.setSwocStrengths(req.swocStrengths());
        society.setSwocWeaknesses(req.swocWeaknesses());
        society.setSwocOpportunities(req.swocOpportunities());
        society.setSwocChallenges(req.swocChallenges());
        society.setEstablishmentYear(req.establishmentYear());
        return societies.save(society);
    }

    @GetMapping("/quarters")
    public List<QuarterSubmission> quarters() {
        Society society = currentUser.society();
        for (Quarter q : Quarter.values()) {
            submissions.findBySocietyIdAndQuarter(society.getId(), q)
                    .orElseGet(() -> submissions.save(new QuarterSubmission(society, q)));
        }
        return submissions.findBySocietyIdOrderByQuarter(society.getId());
    }

    @PostMapping("/quarters/{quarter}/submit")
    public QuarterSubmission submit(@PathVariable Quarter quarter, @Valid @RequestBody SubmitRequest req) {
        Society society = currentUser.society();
        QuarterSubmission s = submissions.findBySocietyIdAndQuarter(society.getId(), quarter)
                .orElseGet(() -> new QuarterSubmission(society, quarter));
        if (s.getStatus() == Status.APPROVED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This quarter is already approved");
        }
        s.setFileName(req.fileName());
        s.setFileUrl(req.fileUrl());
        s.setUploadedAt(LocalDateTime.now());
        s.setStatus(Status.PENDING);
        s.setReviewerName(null);
        s.setReviewedAt(null);
        s.setComment(null);
        return submissions.save(s);
    }
}
