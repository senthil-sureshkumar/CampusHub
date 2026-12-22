package com.triumph.security;

import com.triumph.domain.AppUser;
import com.triumph.domain.RefreshToken;
import com.triumph.repository.RefreshTokenRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;

/**
 * Issues and rotates refresh tokens. A token is single-use: refreshing revokes it and returns a
 * new one. If an already-used token is presented again it was probably stolen, so every
 * session of that user is revoked.
 */
@Service
public class RefreshTokenService {

    public record Issued(AppUser user, String token) {}

    private static final SecureRandom RANDOM = new SecureRandom();

    private final RefreshTokenRepository tokens;
    private final Duration lifetime;

    public RefreshTokenService(RefreshTokenRepository tokens, @Value("${app.jwt.refresh-days}") long refreshDays) {
        this.tokens = tokens;
        this.lifetime = Duration.ofDays(refreshDays);
    }

    @Transactional
    public String issue(AppUser user) {
        tokens.deleteExpired(LocalDateTime.now());
        byte[] raw = new byte[32];
        RANDOM.nextBytes(raw);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        tokens.save(new RefreshToken(user, hash(token), LocalDateTime.now().plus(lifetime)));
        return token;
    }

    /** Validates {@code token}, revokes it, and issues its replacement. */
    @Transactional(noRollbackFor = ResponseStatusException.class)
    public Issued rotate(String token) {
        RefreshToken stored = tokens.findByTokenHash(hash(token))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid refresh token"));
        if (stored.isRevoked()) {
            // Reuse of a spent token: assume theft and end every session of this user.
            tokens.revokeAllForUser(stored.getUser().getId());
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Refresh token already used");
        }
        if (stored.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Refresh token expired");
        }
        stored.setRevoked(true);
        tokens.save(stored);
        return new Issued(stored.getUser(), issue(stored.getUser()));
    }

    @Transactional
    public void revoke(String token) {
        tokens.findByTokenHash(hash(token)).ifPresent(t -> {
            t.setRevoked(true);
            tokens.save(t);
        });
    }

    @Transactional
    public void revokeAll(AppUser user) {
        tokens.revokeAllForUser(user.getId());
    }

    private static String hash(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
