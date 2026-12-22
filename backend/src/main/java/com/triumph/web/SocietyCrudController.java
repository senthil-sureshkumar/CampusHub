package com.triumph.web;

import com.triumph.domain.SocietyOwned;
import com.triumph.repository.SocietyOwnedRepository;
import com.triumph.security.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

/**
 * Generic CRUD for records owned by the faculty user's society. Every query is
 * scoped by the society of the authenticated user, so one society can never
 * read or modify another's data.
 */
public abstract class SocietyCrudController<T extends SocietyOwned<T>> {

    @Autowired
    protected CurrentUser currentUser;

    protected abstract SocietyOwnedRepository<T> repo();

    protected abstract T newEntity();

    @GetMapping
    public List<T> list() {
        return repo().findBySocietyId(currentUser.society().getId());
    }

    @GetMapping("/{id}")
    public T get(@PathVariable Long id) {
        return find(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public T create(@Valid @RequestBody T body) {
        T entity = newEntity();
        entity.copyFrom(body);
        entity.setSociety(currentUser.society());
        return repo().save(entity);
    }

    @PutMapping("/{id}")
    public T update(@PathVariable Long id, @Valid @RequestBody T body) {
        T entity = find(id);
        entity.copyFrom(body);
        return repo().save(entity);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        repo().delete(find(id));
    }

    private T find(Long id) {
        return repo().findByIdAndSocietyId(id, currentUser.society().getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Not found"));
    }
}
