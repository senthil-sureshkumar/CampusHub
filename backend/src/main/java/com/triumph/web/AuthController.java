package com.triumph.web;

import com.triumph.domain.AppUser;
import com.triumph.repository.UserRepository;
import com.triumph.security.CurrentUser;
import com.triumph.security.JwtService;
import com.triumph.security.RefreshTokenService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {}

    /** {@code token} is the short-lived access token; {@code refreshToken} obtains a new pair. */
    public record LoginResponse(String token, String refreshToken, String role, String email, String name,
                                Long societyId) {}

    public record RefreshRequest(@NotBlank String refreshToken) {}

    public record ChangePasswordRequest(@NotBlank String currentPassword,
                                        @NotBlank @Size(min = 8, max = 72) String newPassword) {}

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final JwtService jwt;
    private final RefreshTokenService refreshTokens;
    private final CurrentUser currentUser;

    public AuthController(UserRepository users, PasswordEncoder encoder, JwtService jwt,
                          RefreshTokenService refreshTokens, CurrentUser currentUser) {
        this.users = users;
        this.encoder = encoder;
        this.jwt = jwt;
        this.refreshTokens = refreshTokens;
        this.currentUser = currentUser;
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest req) {
        AppUser user = users.findByEmailIgnoreCase(req.email())
                .filter(u -> encoder.matches(req.password(), u.getPasswordHash()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials"));
        return session(user, refreshTokens.issue(user));
    }

    @PostMapping("/refresh")
    public LoginResponse refresh(@Valid @RequestBody RefreshRequest req) {
        var issued = refreshTokens.rotate(req.refreshToken());
        return session(issued.user(), issued.token());
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(@Valid @RequestBody RefreshRequest req) {
        refreshTokens.revoke(req.refreshToken());
    }

    @GetMapping("/me")
    public LoginResponse me() {
        AppUser user = currentUser.get();
        return new LoginResponse(null, null, user.getRole().name(), user.getEmail(), user.getName(), societyId(user));
    }

    @PostMapping("/change-password")
    public void changePassword(@Valid @RequestBody ChangePasswordRequest req) {
        AppUser user = currentUser.get();
        if (!encoder.matches(req.currentPassword(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Current password is incorrect");
        }
        user.setPasswordHash(encoder.encode(req.newPassword()));
        users.save(user);
        // Signs the user out everywhere else; the current access token stays valid until it expires.
        refreshTokens.revokeAll(user);
    }

    private LoginResponse session(AppUser user, String refreshToken) {
        return new LoginResponse(jwt.generate(user.getEmail(), user.getRole().name()), refreshToken,
                user.getRole().name(), user.getEmail(), user.getName(), societyId(user));
    }

    private static Long societyId(AppUser user) {
        return user.getSociety() == null ? null : user.getSociety().getId();
    }
}
