package com.triumph;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** Files, the remaining data endpoints, teams, pagination and refresh tokens. */
class FeatureApiTest extends ApiTestSupport {

    // ── Files ──────────────────────────────────────────────────────────────

    @Test
    void uploadedFilesCanBeReadOnlyByTheirSocietyAndAdmins() throws Exception {
        String csc = faculty("csc");
        String key = upload(csc, "report.pdf", "application/pdf", PDF);

        byte[] body = mvc.perform(get("/api/files/" + key).header("Authorization", csc))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "application/pdf"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andReturn().getResponse().getContentAsByteArray();
        assertArrayEquals(PDF, body);

        mvc.perform(get("/api/files/" + key).header("Authorization", admin())).andExpect(status().isOk());
        mvc.perform(get("/api/files/" + key).header("Authorization", faculty("rac"))).andExpect(status().isNotFound());
        mvc.perform(get("/api/files/" + key)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/files/not-a-uuid").header("Authorization", csc)).andExpect(status().isNotFound());
    }

    @Test
    void adminsCannotUploadAndBadFilesAreRejected() throws Exception {
        mvc.perform(multipart("/api/files").file(new MockMultipartFile("file", "a.pdf", "application/pdf", PDF))
                        .header("Authorization", admin()))
                .andExpect(status().isForbidden());

        String csc = faculty("csc");
        // HTML and SVG could run script when opened, so they are not on the allow-list.
        for (String type : new String[]{"text/html", "image/svg+xml", "application/x-msdownload"}) {
            mvc.perform(multipart("/api/files").file(new MockMultipartFile("file", "x", type, "<script>".getBytes()))
                            .header("Authorization", csc))
                    .andExpect(status().isUnsupportedMediaType());
        }
        // A declared PDF whose bytes are not a PDF is refused.
        mvc.perform(multipart("/api/files")
                        .file(new MockMultipartFile("file", "fake.pdf", "application/pdf", "MZ-not-a-pdf".getBytes()))
                        .header("Authorization", csc))
                .andExpect(status().isUnsupportedMediaType());
        mvc.perform(multipart("/api/files").file(new MockMultipartFile("file", "e.pdf", "application/pdf", new byte[0]))
                        .header("Authorization", csc))
                .andExpect(status().isBadRequest());
    }

    @Test
    void recordsMayOnlyReferenceTheirOwnFiles() throws Exception {
        String csc = faculty("csc");
        String rac = faculty("rac");
        String cscKey = upload(csc, "proof.pdf", "application/pdf", PDF);
        String body = "{\"category\":\"WORKSHOP\",\"title\":\"Proofed\",\"status\":\"COMPLETED\","
                + "\"proofFileName\":\"proof.pdf\",\"proofFileKey\":\"%s\"}";

        mvc.perform(post("/api/faculty/activities").header("Authorization", rac)
                        .contentType(MediaType.APPLICATION_JSON).content(body.formatted(cscKey)))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/faculty/activities").header("Authorization", csc)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body.formatted("00000000-0000-0000-0000-000000000000")))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/faculty/activities").header("Authorization", csc)
                        .contentType(MediaType.APPLICATION_JSON).content(body.formatted(cscKey)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.proofFileKey").value(cscKey));
    }

    @Test
    void clientsCannotSetIdsOrOwnership() throws Exception {
        String csc = faculty("csc");
        String created = mvc.perform(post("/api/faculty/meetings").header("Authorization", csc)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"id\":999999,\"society\":{\"id\":2},\"meetingNo\":\"M-X\"}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        assertNotEquals(999999L, idOf(created));
        // The response never exposes the owning society.
        assertFalse(json.readTree(created).has("society"));
    }

    // ── New data endpoints ─────────────────────────────────────────────────

    @Test
    void minutesOfMeetingCrud() throws Exception {
        String csy = faculty("csy");
        String key = upload(csy, "mom.png", "image/png", new byte[]{(byte) 0x89, 'P', 'N', 'G', 1, 2, 3});
        String created = mvc.perform(post("/api/faculty/mom").header("Authorization", csy)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"meetingNo\":\"M1\",\"date\":\"2026-08-01\",\"host\":\"Prof. K\","
                                + "\"agenda\":\"Plan\",\"proofFileKey\":\"" + key + "\",\"proofFileName\":\"mom.png\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.proofFileKey").value(key))
                .andReturn().getResponse().getContentAsString();
        long id = idOf(created);

        mvc.perform(put("/api/faculty/mom/" + id).header("Authorization", csy)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"meetingNo\":\"M1\",\"completionStatus\":\"Done\",\"proofFileKey\":\"" + key + "\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.completionStatus").value("Done"));
        mvc.perform(get("/api/faculty/mom").header("Authorization", csy)).andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get("/api/faculty/mom/" + id).header("Authorization", faculty("rac"))).andExpect(status().isNotFound());
        mvc.perform(post("/api/faculty/mom").header("Authorization", csy)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"host\":\"no meeting number\"}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.errors.meetingNo").exists());
        mvc.perform(delete("/api/faculty/mom/" + id).header("Authorization", csy)).andExpect(status().isNoContent());
    }

    @Test
    void developmentActivitiesAndRecordsRoundTrip() throws Exception {
        String wit = faculty("wit");

        mvc.perform(post("/api/faculty/development-activities").header("Authorization", wit)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"quarter\":\"2\",\"eventName\":\"Hack Night\",\"durationFrom\":\"2026-09-01\","
                                + "\"durationTo\":\"2026-09-02\",\"outcome\":\"Good\"}"))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.eventName").value("Hack Night"));
        mvc.perform(post("/api/faculty/development-activities").header("Authorization", wit)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"quarter\":\"22\",\"eventName\":\"Bad\"}"))
                .andExpect(status().isBadRequest());

        String record = mvc.perform(post("/api/faculty/records").header("Authorization", wit)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"category\":\"STUDENT_DATA\",\"academicYear\":\"2026-27\",\"fileName\":\"s.csv\","
                                + "\"parsedData\":[[\"Name\",\"ID\"],[\"Asha\",\"S1\"]]}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        JsonNode node = json.readTree(record);
        assertEquals("Asha", node.get("parsedData").get(1).get(0).asText());
        assertNotNull(node.get("uploadedAt"));
    }

    // ── Teams ──────────────────────────────────────────────────────────────

    @Test
    void teamsAreReplacedAsAWholeAndValidated() throws Exception {
        String ecell = faculty("ecell");
        String key = upload(ecell, "m.png", "image/png", new byte[]{(byte) 0x89, 'P', 'N', 'G', 9});
        String seats = "[{\"role\":\"M\",\"title\":\"MASTERMIND\",\"name\":\"Asha\",\"memberId\":\"S1\",\"photoKey\":\"" + key
                + "\"},{\"role\":\"A\",\"title\":\"ADVOCATE\",\"name\":\"Ravi\",\"memberId\":\"S2\"}]";

        mvc.perform(put("/api/faculty/teams/MAGIC").header("Authorization", ecell)
                        .contentType(MediaType.APPLICATION_JSON).content(seats))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(2));
        // Saving again replaces rather than appends.
        mvc.perform(put("/api/faculty/teams/MAGIC").header("Authorization", ecell)
                        .contentType(MediaType.APPLICATION_JSON).content(seats))
                .andExpect(jsonPath("$.length()").value(2));
        mvc.perform(get("/api/faculty/teams/MAGIC").header("Authorization", ecell))
                .andExpect(jsonPath("$.length()").value(2)).andExpect(jsonPath("$[0].photoKey").value(key));

        // "M" is a MAGIC seat but not a SCOPE seat; duplicates are refused too.
        mvc.perform(put("/api/faculty/teams/SCOPE").header("Authorization", ecell)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("[{\"role\":\"M\",\"name\":\"x\"}]"))
                .andExpect(status().isBadRequest());
        mvc.perform(put("/api/faculty/teams/MAGIC").header("Authorization", ecell)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("[{\"role\":\"M\",\"name\":\"x\"},{\"role\":\"M\",\"name\":\"y\"}]"))
                .andExpect(status().isBadRequest());

        mvc.perform(get("/api/faculty/teams/MAGIC").header("Authorization", faculty("rac")))
                .andExpect(jsonPath("$.length()").value(0));
        mvc.perform(delete("/api/faculty/teams/MAGIC").header("Authorization", ecell)).andExpect(status().isOk());
        mvc.perform(get("/api/faculty/teams/MAGIC").header("Authorization", ecell))
                .andExpect(jsonPath("$.length()").value(0));
    }

    // ── Pagination ─────────────────────────────────────────────────────────

    @Test
    void listsCanBePaged() throws Exception {
        String aif = faculty("aif");
        StringBuilder rows = new StringBuilder("[");
        for (int i = 1; i <= 5; i++) rows.append(i > 1 ? "," : "").append("{\"studentName\":\"Student ").append(i).append("\"}");
        mvc.perform(post("/api/faculty/student-members/bulk").header("Authorization", aif)
                        .contentType(MediaType.APPLICATION_JSON).content(rows.append("]").toString()))
                .andExpect(status().isCreated());

        mvc.perform(get("/api/faculty/student-members?page=0&size=2").header("Authorization", aif))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Total-Count", "5"))
                .andExpect(header().string("X-Total-Pages", "3"))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].studentName").value("Student 1"));
        mvc.perform(get("/api/faculty/student-members?page=2&size=2").header("Authorization", aif))
                .andExpect(jsonPath("$.length()").value(1)).andExpect(jsonPath("$[0].studentName").value("Student 5"));
        // Without paging parameters everything is returned, as before.
        mvc.perform(get("/api/faculty/student-members").header("Authorization", aif))
                .andExpect(jsonPath("$.length()").value(5));
        // An oversized page is clamped instead of loading an unbounded number of rows.
        mvc.perform(get("/api/faculty/student-members?size=100000").header("Authorization", aif))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(5));
        mvc.perform(delete("/api/faculty/student-members").header("Authorization", aif)).andExpect(status().isOk());
    }

    // ── Quarterly files ────────────────────────────────────────────────────

    @Test
    void quarterlySubmissionNeedsAnOwnedFileAndAdminCanOpenIt() throws Exception {
        String csy = faculty("csy");
        String admin = admin();
        String other = upload(faculty("lds"), "theirs.pdf", "application/pdf", PDF);
        String mine = upload(csy, "q2.pdf", "application/pdf", PDF);
        String submit = "{\"fileName\":\"q2.pdf\",\"fileKey\":\"%s\"}";

        mvc.perform(post("/api/faculty/quarters/Q2/submit").header("Authorization", csy)
                        .contentType(MediaType.APPLICATION_JSON).content(submit.formatted(other)))
                .andExpect(status().isBadRequest());
        String res = mvc.perform(post("/api/faculty/quarters/Q2/submit").header("Authorization", csy)
                        .contentType(MediaType.APPLICATION_JSON).content(submit.formatted(mine)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.fileUrl").value("/api/files/" + mine))
                .andReturn().getResponse().getContentAsString();
        assertEquals(mine, json.readTree(res).get("fileKey").asText());

        mvc.perform(get("/api/files/" + mine).header("Authorization", admin)).andExpect(status().isOk());
    }

    // ── Refresh tokens ─────────────────────────────────────────────────────

    @Test
    void refreshTokensRotateAndReuseIsDetected() throws Exception {
        JsonNode first = loginBody("faculty.csc@campushub.local", "Faculty@12345");
        String refresh1 = first.get("refreshToken").asText();
        assertFalse(refresh1.isBlank());

        JsonNode second = refresh(refresh1);
        String refresh2 = second.get("refreshToken").asText();
        assertNotEquals(refresh1, refresh2);
        mvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + second.get("token").asText()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.email").value("faculty.csc@campushub.local"));

        // Presenting the spent token again is treated as theft: it fails and kills the whole chain.
        refreshRequest(refresh1).andExpect(status().isUnauthorized());
        refreshRequest(refresh2).andExpect(status().isUnauthorized());
        refreshRequest("garbage").andExpect(status().isUnauthorized());
    }

    @Test
    void logoutRevokesTheRefreshToken() throws Exception {
        String refresh = loginBody("faculty.rac@campushub.local", "Faculty@12345").get("refreshToken").asText();
        mvc.perform(post("/api/auth/logout").contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("refreshToken", refresh))))
                .andExpect(status().isNoContent());
        refreshRequest(refresh).andExpect(status().isUnauthorized());
    }

    @Test
    void changingPasswordEndsOtherSessions() throws Exception {
        String email = "faculty.pmc@campushub.local";
        JsonNode session = loginBody(email, "Faculty@12345");
        String bearer = "Bearer " + session.get("token").asText();
        try {
            mvc.perform(post("/api/auth/change-password").header("Authorization", bearer)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"currentPassword\":\"Faculty@12345\",\"newPassword\":\"Changed@12345\"}"))
                    .andExpect(status().isOk());
            refreshRequest(session.get("refreshToken").asText()).andExpect(status().isUnauthorized());
            loginBody(email, "Changed@12345");
        } finally {
            String restored = "Bearer " + loginBody(email, "Changed@12345").get("token").asText();
            mvc.perform(post("/api/auth/change-password").header("Authorization", restored)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"currentPassword\":\"Changed@12345\",\"newPassword\":\"Faculty@12345\"}"));
        }
    }

    private org.springframework.test.web.servlet.ResultActions refreshRequest(String token) throws Exception {
        return mvc.perform(post("/api/auth/refresh").contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("refreshToken", token))));
    }

    private JsonNode refresh(String token) throws Exception {
        return json.readTree(refreshRequest(token).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString());
    }
}
