package com.triumph;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import com.triumph.storage.OrphanFileCleaner;

import java.time.Duration;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Password-guessing limits and clean-up of files nothing refers to. */
class HardeningTest extends ApiTestSupport {

    @Autowired OrphanFileCleaner cleaner;

    private void tryLogin(String email, String password, int expected) throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("email", email, "password", password))))
                .andExpect(status().is(expected));
    }

    @Test
    void repeatedWrongPasswordsLockTheAccountOutTemporarily() throws Exception {
        String victim = "faculty.wit@campushub.local";
        for (int i = 0; i < 5; i++) tryLogin(victim, "wrong-" + i, 401);

        // Even the correct password is refused while locked, so guessing gains nothing.
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("email", victim, "password", "Faculty@12345"))))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"));

        // Other accounts are unaffected.
        tryLogin("faculty.csc@campushub.local", "Faculty@12345", 200);
    }

    @Test
    void aSuccessfulLoginClearsEarlierMistakes() throws Exception {
        String email = "faculty.lds@campushub.local";
        for (int i = 0; i < 4; i++) tryLogin(email, "nope", 401);
        tryLogin(email, "Faculty@12345", 200);
        for (int i = 0; i < 4; i++) tryLogin(email, "nope", 401); // would be locked if the 4 earlier ones still counted
        tryLogin(email, "Faculty@12345", 200);
    }

    @Test
    void cleanupRemovesOnlyFilesNothingReferences() throws Exception {
        String csc = faculty("csc");
        String used = upload(csc, "used.pdf", "application/pdf", PDF);
        String abandoned = upload(csc, "abandoned.pdf", "application/pdf", PDF);
        mvc.perform(post("/api/faculty/activities").header("Authorization", csc).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("category", "EVENT", "title", "Fest", "status", "COMPLETED",
                                "proofFileName", "used.pdf", "proofFileKey", used))))
                .andExpect(status().isCreated());

        assertEquals(0, cleaner.purge(Duration.ofHours(1))); // fresh uploads are never touched
        mvc.perform(get("/api/files/" + abandoned).header("Authorization", csc)).andExpect(status().isOk());

        int removed = cleaner.purge(Duration.ZERO);
        assertTrue(removed >= 1);
        mvc.perform(get("/api/files/" + abandoned).header("Authorization", csc)).andExpect(status().isNotFound());
        mvc.perform(get("/api/files/" + used).header("Authorization", csc)).andExpect(status().isOk());
        assertEquals(0, cleaner.purge(Duration.ZERO)); // nothing left to remove
    }
}
