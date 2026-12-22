package com.triumph;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class ApiIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    private String login(String email, String password) throws Exception {
        String body = json.writeValueAsString(java.util.Map.of("email", email, "password", password));
        String res = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return "Bearer " + json.readTree(res).get("token").asText();
    }

    private String faculty(String acronym) throws Exception {
        return login("faculty." + acronym + "@campushub.local", "Faculty@12345");
    }

    @Test
    void wrongPasswordIsRejected() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@campushub.local\",\"password\":\"nope\"}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void protectedEndpointsNeedAToken() throws Exception {
        mvc.perform(get("/api/faculty/activities")).andExpect(status().isUnauthorized());
    }

    @Test
    void facultyCannotUseAdminEndpoints() throws Exception {
        mvc.perform(get("/api/admin/stats").header("Authorization", faculty("csc")))
                .andExpect(status().isForbidden());
    }

    @Test
    void validationErrorsAreReturnedPerField() throws Exception {
        mvc.perform(post("/api/faculty/activities").header("Authorization", faculty("csc"))
                        .contentType(MediaType.APPLICATION_JSON).content("{\"category\":\"EVENT\",\"status\":\"UPCOMING\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.title").exists());
    }

    @Test
    void societiesAreIsolatedFromEachOther() throws Exception {
        String csc = faculty("csc");
        String rac = faculty("rac");
        String created = mvc.perform(post("/api/faculty/activities").header("Authorization", csc)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"category\":\"WORKSHOP\",\"title\":\"Intro to Git\",\"status\":\"UPCOMING\",\"date\":\"2026-02-01\"}"))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        long id = json.readTree(created).get("id").asLong();

        // Owner sees it, another society gets 404 and an empty list.
        mvc.perform(get("/api/faculty/activities/" + id).header("Authorization", csc)).andExpect(status().isOk());
        mvc.perform(get("/api/faculty/activities/" + id).header("Authorization", rac)).andExpect(status().isNotFound());
        mvc.perform(delete("/api/faculty/activities/" + id).header("Authorization", rac)).andExpect(status().isNotFound());
        mvc.perform(get("/api/faculty/activities").header("Authorization", rac))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));

        mvc.perform(delete("/api/faculty/activities/" + id).header("Authorization", csc))
                .andExpect(status().isNoContent());
    }

    @Test
    void quarterlyReviewFlow() throws Exception {
        String fac = faculty("elx");
        String admin = login("admin@campushub.local", "Admin@12345");
        long societyId = json.readTree(mvc.perform(get("/api/faculty/society").header("Authorization", fac))
                .andReturn().getResponse().getContentAsString()).get("id").asLong();

        // Cannot review before anything is submitted.
        mvc.perform(post("/api/admin/societies/" + societyId + "/quarters/Q1/review").header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"APPROVED\"}"))
                .andExpect(status().isConflict());

        mvc.perform(post("/api/faculty/quarters/Q1/submit").header("Authorization", fac)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fileName\":\"q1.pdf\",\"fileUrl\":\"/files/q1.pdf\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PENDING"));

        String reviewed = mvc.perform(post("/api/admin/societies/" + societyId + "/quarters/Q1/review")
                        .header("Authorization", admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"REJECTED\",\"comment\":\"Add attendance sheet\"}"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        JsonNode node = json.readTree(reviewed);
        assertEquals("REJECTED", node.get("status").asText());
        assertEquals("College Admin", node.get("reviewerName").asText());

        // Faculty can resubmit after a rejection.
        mvc.perform(post("/api/faculty/quarters/Q1/submit").header("Authorization", fac)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fileName\":\"q1-v2.pdf\",\"fileUrl\":\"/files/q1-v2.pdf\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PENDING"));
    }
}
