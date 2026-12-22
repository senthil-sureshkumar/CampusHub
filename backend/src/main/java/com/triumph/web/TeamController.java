package com.triumph.web;

import com.triumph.domain.TeamMember;
import com.triumph.domain.TeamMember.Team;
import com.triumph.repository.TeamMemberRepository;
import com.triumph.security.CurrentUser;
import com.triumph.storage.FileStorageService;
import com.triumph.web.Dtos.TeamMemberDto;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * The MAGIC (student) and SCOPE (faculty) teams: five seats each, one letter per seat.
 * A team is read and replaced as a whole.
 */
@RestController
@RequestMapping("/api/faculty/teams/{team}")
public class TeamController {

    private final TeamMemberRepository repo;
    private final CurrentUser currentUser;
    private final FileStorageService storage;
    private final Validator validator;

    public TeamController(TeamMemberRepository repo, CurrentUser currentUser, FileStorageService storage,
                          Validator validator) {
        this.validator = validator;
        this.repo = repo;
        this.currentUser = currentUser;
        this.storage = storage;
    }

    @GetMapping
    public List<TeamMemberDto> get(@PathVariable Team team) {
        return repo.findBySocietyIdAndTeamOrderById(currentUser.society().getId(), team)
                .stream().map(TeamMemberDto::of).toList();
    }

    @PutMapping
    @Transactional
    public List<TeamMemberDto> replace(@PathVariable Team team, @RequestBody List<TeamMemberDto> seats) {
        if (seats == null || seats.size() > 5) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A team has at most five seats");
        }
        var society = currentUser.society();
        Set<String> seen = new HashSet<>();
        for (TeamMemberDto s : seats) {
            for (ConstraintViolation<TeamMemberDto> v : validator.validate(s)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, v.getPropertyPath() + " " + v.getMessage());
            }
            // MAGIC seats are the letters of "MAGIC", SCOPE seats the letters of "SCOPE".
            if (!team.name().contains(s.role()) || !seen.add(s.role())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid or duplicate seat: " + s.role());
            }
            if (s.photoKey() != null && !s.photoKey().isBlank()) {
                storage.assertOwned(List.of(s.photoKey()), society.getId());
            }
        }
        repo.deleteBySocietyIdAndTeam(society.getId(), team);
        repo.flush();
        List<TeamMember> rows = seats.stream().map(s -> {
            TeamMember t = new TeamMember();
            t.setSociety(society);
            t.setTeam(team);
            t.setRole(s.role());
            t.setTitle(s.title() == null ? s.role() : s.title());
            t.setName(s.name());
            t.setMemberId(s.memberId());
            t.setPhotoKey(s.photoKey() == null || s.photoKey().isBlank() ? null : s.photoKey());
            return t;
        }).toList();
        return repo.saveAll(rows).stream().map(TeamMemberDto::of).toList();
    }

    @DeleteMapping
    @Transactional
    public void clear(@PathVariable Team team) {
        repo.deleteBySocietyIdAndTeam(currentUser.society().getId(), team);
    }
}
