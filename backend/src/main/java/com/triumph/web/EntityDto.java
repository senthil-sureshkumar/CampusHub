package com.triumph.web;

import java.util.List;

/** A request/response shape for one entity type; knows how to write itself onto an entity. */
public interface EntityDto<E> {

    /** Copies the client-editable fields onto {@code entity} (never the id or the society). */
    void applyTo(E entity);

    /** Keys of uploaded files this payload refers to; the server checks they belong to the caller. */
    default List<String> fileKeys() {
        return List.of();
    }
}
