package com.triumph.web;

import com.triumph.domain.QuarterSubmission;
import com.triumph.domain.QuarterSubmission.Quarter;
import com.triumph.domain.QuarterSubmission.Status;
import com.triumph.domain.Society;
import com.triumph.repository.QuarterSubmissionRepository;
import com.triumph.repository.SocietyRepository;
import com.triumph.security.CurrentUser;
import com.triumph.storage.FileStorageService;
import com.triumph.web.Dtos.ProfileRequest;
import com.triumph.web.Dtos.QuarterDto;
import com.triumph.web.Dtos.SocietyDto;
import com.triumph.web.Dtos.SubmitRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

/** Faculty-only endpoints for the society profile and quarterly submissions. */
@RestController
@RequestMapping("/api/faculty")
public class FacultyController {

    private final CurrentUser currentUser;
    private final SocietyRepository societies;
    private final QuarterSubmissionRepository submissions;
    private final FileStorageService storage;

    public FacultyController(CurrentUser currentUser, SocietyRepository societies,
                             QuarterSubmissionRepository submissions, FileStorageService storage) {
        this.currentUser = currentUser;
        this.societies = societies;
        this.submissions = submissions;
        this.storage = storage;
    }

    @GetMapping("/society")
    public SocietyDto society() {
        return SocietyDto.of(currentUser.society());
    }

    @PutMapping("/society")
    public SocietyDto updateProfile(@Valid @RequestBody ProfileRequest req) {
        Society society = societies.findById(currentUser.society().getId()).orElseThrow();
        String proofKey = req.establishmentProofKey() == null || req.establishmentProofKey().isBlank()
                ? null : req.establishmentProofKey();
        if (proofKey != null) storage.assertOwned(List.of(proofKey), society.getId());
        boolean establishmentChanged = !java.util.Objects.equals(society.getEstablishmentYear(), req.establishmentYear())
                || !java.util.Objects.equals(society.getEstablishmentProofKey(), proofKey);
        society.setVision(req.vision());
        society.setMission(req.mission());
        society.setSwocStrengths(req.swocStrengths());
        society.setSwocWeaknesses(req.swocWeaknesses());
        society.setSwocOpportunities(req.swocOpportunities());
        society.setSwocChallenges(req.swocChallenges());
        society.setEstablishmentYear(req.establishmentYear());
        society.setEstablishmentProofKey(proofKey);
        society.setEstablishmentProofName(proofKey == null ? null : req.establishmentProofName());
        if (establishmentChanged) {
            society.setEstablishmentReviewStatus(com.triumph.domain.ReviewStatus.PENDING);
            society.setEstablishmentReviewRemarks(null);
            society.setEstablishmentReviewedAt(null);
        }
        return SocietyDto.of(societies.save(society));
    }

    @GetMapping("/quarters")
    public List<QuarterDto> quarters() {
        Society society = currentUser.society();
        for (Quarter q : Quarter.values()) {
            submissions.findBySocietyIdAndQuarter(society.getId(), q)
                    .orElseGet(() -> submissions.save(new QuarterSubmission(society, q)));
        }
        return submissions.findBySocietyIdOrderByQuarter(society.getId()).stream().map(QuarterDto::of).toList();
    }

    @PostMapping("/quarters/{quarter}/submit")
    public QuarterDto submit(@PathVariable Quarter quarter, @Valid @RequestBody SubmitRequest req) {
        Society society = currentUser.society();
        storage.assertOwned(List.of(req.fileKey()), society.getId());
        QuarterSubmission s = submissions.findBySocietyIdAndQuarter(society.getId(), quarter)
                .orElseGet(() -> new QuarterSubmission(society, quarter));
        if (s.getStatus() == Status.APPROVED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This quarter is already approved");
        }
        s.setFileName(req.fileName());
        s.setFileKey(req.fileKey());
        s.setUploadedAt(LocalDateTime.now());
        s.setStatus(Status.PENDING);
        s.setReviewerName(null);
        s.setReviewedAt(null);
        s.setComment(null);
        return QuarterDto.of(submissions.save(s));
    }
}
