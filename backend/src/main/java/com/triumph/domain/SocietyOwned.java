package com.triumph.domain;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

/**
 * Base class for every record that belongs to one society. The society is never
 * bound from request JSON ({@link JsonIgnore}); it is always taken from the
 * authenticated faculty user, so a faculty member cannot write to another society.
 */
@MappedSuperclass
@Getter
@Setter
public abstract class SocietyOwned<T extends SocietyOwned<T>> {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "society_id", nullable = false)
    private Society society;

    /** Copies the client-editable fields (never id or society) from {@code src}. */
    public abstract void copyFrom(T src);
}
