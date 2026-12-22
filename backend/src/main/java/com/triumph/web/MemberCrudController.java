package com.triumph.web;

import com.triumph.domain.SocietyOwned;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Member lists add two operations to plain CRUD: importing a whole parsed file in
 * one request, and clearing the list. Both are scoped to the caller's society.
 */
public abstract class MemberCrudController<E extends SocietyOwned, D extends EntityDto<E>>
        extends SocietyCrudController<E, D> {

    /** Keeps one request from loading an unbounded number of rows. */
    private static final int MAX_BULK_ROWS = 5000;

    @Autowired
    private Validator validator;

    @PostMapping("/bulk")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public List<D> bulkCreate(@RequestBody List<D> rows) {
        if (rows == null || rows.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No rows supplied");
        }
        if (rows.size() > MAX_BULK_ROWS) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "At most " + MAX_BULK_ROWS + " rows per import");
        }
        var society = currentUser.society();
        List<E> entities = new ArrayList<>(rows.size());
        for (int i = 0; i < rows.size(); i++) {
            D row = rows.get(i);
            if (row == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Row " + (i + 1) + " is empty");
            }
            for (ConstraintViolation<D> v : validator.validate(row)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Row " + (i + 1) + ": " + v.getPropertyPath() + " " + v.getMessage());
            }
            E entity = newEntity();
            row.applyTo(entity);
            entity.setSociety(society);
            entities.add(entity);
        }
        return repo().saveAll(entities).stream().map(this::toDto).toList();
    }

    /** Removes every member of the caller's society. */
    @DeleteMapping
    @ResponseStatus(HttpStatus.OK)
    @Transactional
    public Map<String, Long> clear() {
        return Map.of("deleted", repo().deleteBySocietyId(currentUser.society().getId()));
    }
}
