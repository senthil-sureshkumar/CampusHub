package com.triumph;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

// Auth is JWT-based with our own user table, so Spring's default in-memory user is not wanted.
@SpringBootApplication(exclude = org.springframework.boot.autoconfigure.security.servlet.UserDetailsServiceAutoConfiguration.class)
@EnableScheduling
public class TriumphApplication {
    public static void main(String[] args) {
        SpringApplication.run(TriumphApplication.class, args);
    }
}
