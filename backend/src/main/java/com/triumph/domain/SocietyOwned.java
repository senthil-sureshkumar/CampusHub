package com.triumph.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

/**
 * Base class for every record that belongs to one society. The society is set by
 * the server from the authenticated faculty user and is never part of a request
 * body, so a faculty member cannot write to another society.
 */
@MappedSuperclass
@Getter
@Setter
public abstract class SocietyOwned {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "society_id", nullable = false)
    private Society society;
}
