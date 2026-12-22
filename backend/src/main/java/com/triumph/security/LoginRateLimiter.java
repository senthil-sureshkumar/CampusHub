package com.triumph.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Slows down password guessing: after {@code maxFailures} wrong passwords for the same account
 * from the same address within the window, further attempts are refused until the oldest
 * failure ages out. A successful login clears the record. State is in memory, so it is per
 * instance and resets on restart; put a shared store behind it if the API is scaled out.
 */
@Component
public class LoginRateLimiter {

    private final int maxFailures;
    private final Duration window;
    private final Map<String, Deque<Instant>> failures = new ConcurrentHashMap<>();

    public LoginRateLimiter(@Value("${app.login.max-failures:5}") int maxFailures,
                            @Value("${app.login.window-minutes:15}") long windowMinutes) {
        this.maxFailures = maxFailures;
        this.window = Duration.ofMinutes(windowMinutes);
    }

    /** Seconds the caller must wait, or 0 if an attempt is allowed. */
    public long retryAfterSeconds(String email, String address) {
        Deque<Instant> attempts = failures.get(key(email, address));
        if (attempts == null) return 0;
        synchronized (attempts) {
            prune(attempts);
            if (attempts.size() < maxFailures) return 0;
            long wait = Duration.between(Instant.now(), attempts.peekFirst().plus(window)).getSeconds();
            return Math.max(wait, 1);
        }
    }

    public void recordFailure(String email, String address) {
        Deque<Instant> attempts = failures.computeIfAbsent(key(email, address), k -> new ArrayDeque<>());
        synchronized (attempts) {
            prune(attempts);
            attempts.addLast(Instant.now());
        }
        if (failures.size() > 10_000) purgeIdle(); // keeps a flood of made-up emails from growing the map
    }

    public void recordSuccess(String email, String address) {
        failures.remove(key(email, address));
    }

    private void purgeIdle() {
        failures.entrySet().removeIf(e -> {
            synchronized (e.getValue()) {
                prune(e.getValue());
                return e.getValue().isEmpty();
            }
        });
    }

    private void prune(Deque<Instant> attempts) {
        Instant cutoff = Instant.now().minus(window);
        while (!attempts.isEmpty() && attempts.peekFirst().isBefore(cutoff)) attempts.removeFirst();
    }

    private static String key(String email, String address) {
        return email.trim().toLowerCase(Locale.ROOT) + "|" + address;
    }
}
