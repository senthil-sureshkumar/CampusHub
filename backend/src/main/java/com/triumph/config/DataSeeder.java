package com.triumph.config;

import com.triumph.domain.AppUser;
import com.triumph.domain.Role;
import com.triumph.domain.Society;
import com.triumph.repository.SocietyRepository;
import com.triumph.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Demo data for local development only (app.seed.enabled=true, dev profile).
 * Creates a few clubs, one admin and one faculty user per club.
 */
@Component
@ConditionalOnProperty(name = "app.seed.enabled", havingValue = "true")
public class DataSeeder implements CommandLineRunner {

    private final SocietyRepository societies;
    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final String adminPassword;
    private final String facultyPassword;

    public DataSeeder(SocietyRepository societies, UserRepository users, PasswordEncoder encoder,
                      @Value("${app.seed.admin-password}") String adminPassword,
                      @Value("${app.seed.faculty-password}") String facultyPassword) {
        this.societies = societies;
        this.users = users;
        this.encoder = encoder;
        this.adminPassword = adminPassword;
        this.facultyPassword = facultyPassword;
    }

    @Override
    public void run(String... args) {
        if (users.count() > 0) {
            return;
        }
        users.save(new AppUser("admin@campushub.local", encoder.encode(adminPassword),
                "College Admin", Role.ADMIN, null));

        // Same clubs, order and ids (1..12) as src/mock/societies.ts in the frontend.
        List<Society> clubs = societies.saveAll(List.of(
                new Society("Computer Science Club", "CSC", null),
                new Society("Robotics & Automation Club", "RAC", null),
                new Society("Electronics Society", "ELX", null),
                new Society("Artificial Intelligence Forum", "AIF", null),
                new Society("Cyber Security Club", "CSY", null),
                new Society("Women in Technology", "WIT", null),
                new Society("Entrepreneurship Cell", "ECELL", null),
                new Society("Photography & Media Club", "PMC", null),
                new Society("Literary & Debate Society", "LDS", null),
                new Society("Sustainability Club", "SUS", null),
                new Society("Sports & Wellness Club", "SWC", null),
                new Society("Social Outreach Cell", "SOC", null)));

        for (Society club : clubs) {
            String email = "faculty." + club.getAcronym().toLowerCase() + "@campushub.local";
            users.save(new AppUser(email, encoder.encode(facultyPassword),
                    club.getAcronym() + " Coordinator", Role.FACULTY, club));
        }
    }
}
