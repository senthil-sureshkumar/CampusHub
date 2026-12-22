package com.triumph.web;

import com.triumph.domain.Reviewable;
import com.triumph.domain.SocietyOwned;
import com.triumph.repository.SocietyOwnedRepository;
import com.triumph.security.CurrentUser;
import com.triumph.storage.FileStorageService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

/**
 * Generic CRUD for records owned by the faculty user's society. Every query is scoped by
 * the society of the authenticated user, so one society can never read or modify another's
 * data. Requests and responses use DTOs, never entities.
 *
 * <p>{@code GET} returns every row by default. Pass {@code page} (0-based) and/or {@code size}
 * (1-200, default 20) to page through them; the total comes back in {@code X-Total-Count}.
 */
public abstract class SocietyCrudController<E extends SocietyOwned, D extends EntityDto<E>> {

    private static final int DEFAULT_PAGE_SIZE = 20;
    private static final int MAX_PAGE_SIZE = 200;

    @Autowired
    protected CurrentUser currentUser;

    @Autowired
    protected FileStorageService storage;

    protected abstract SocietyOwnedRepository<E> repo();

    protected abstract E newEntity();

    protected abstract D toDto(E entity);

    @GetMapping
    public ResponseEntity<List<D>> list(@RequestParam(required = false) Integer page,
                                        @RequestParam(required = false) Integer size) {
        Long societyId = currentUser.society().getId();
        Sort byId = Sort.by("id");
        if (page == null && size == null) {
            return ResponseEntity.ok(repo().findBySocietyId(societyId, byId).stream().map(this::toDto).toList());
        }
        int pageSize = Math.min(Math.max(size == null ? DEFAULT_PAGE_SIZE : size, 1), MAX_PAGE_SIZE);
        Page<E> result = repo().findBySocietyId(societyId, PageRequest.of(Math.max(page == null ? 0 : page, 0), pageSize, byId));
        return ResponseEntity.ok()
                .header("X-Total-Count", String.valueOf(result.getTotalElements()))
                .header("X-Total-Pages", String.valueOf(result.getTotalPages()))
                .body(result.getContent().stream().map(this::toDto).toList());
    }

    @GetMapping("/{id}")
    public D get(@PathVariable Long id) {
        return toDto(find(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public D create(@Valid @RequestBody D body) {
        storage.assertOwned(body.fileKeys(), currentUser.society().getId());
        E entity = newEntity();
        body.applyTo(entity);
        entity.setSociety(currentUser.society());
        return toDto(repo().save(entity));
    }

    @PutMapping("/{id}")
    public D update(@PathVariable Long id, @Valid @RequestBody D body) {
        E entity = find(id);
        storage.assertOwned(body.fileKeys(), currentUser.society().getId());
        body.applyTo(entity);
        // Changed data has to be verified again.
        if (entity instanceof Reviewable r) r.resetReview();
        return toDto(repo().save(entity));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        repo().delete(find(id));
    }

    private E find(Long id) {
        return repo().findByIdAndSocietyId(id, currentUser.society().getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Not found"));
    }
}
