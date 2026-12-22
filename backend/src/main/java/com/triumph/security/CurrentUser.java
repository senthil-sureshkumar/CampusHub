package com.triumph.security;

import com.triumph.domain.AppUser;
import com.triumph.domain.Society;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/** Access to the authenticated user for the current request. */
@Component
public class CurrentUser {

    public AppUser get() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !(auth.getPrincipal() instanceof AuthUser principal)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        return principal.user();
    }

    /** The faculty user's society; 403 if the user is not bound to one. */
    public Society society() {
        Society society = get().getSociety();
        if (society == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "User is not linked to a society");
        }
        return society;
    }
}
