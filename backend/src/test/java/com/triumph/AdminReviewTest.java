package com.triumph;

import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/** The administrator's cross-society verification queues. */
class AdminReviewTest extends ApiTestSupport {

    private JsonNode fetch(String bearer, String url) throws Exception {
        return json.readTree(mvc.perform(get(url).header("Authorization", bearer))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }

    private String send(String method, String bearer, String url, Object body) throws Exception {
        var req = method.equals("PUT") ? put(url) : post(url);
        return mvc.perform(req.header("Authorization", bearer).contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(body)))
                .andReturn().getResponse().getContentAsString();
    }

    private JsonNode find(JsonNode list, long id) {
        for (JsonNode n : list) if (n.get("id").asLong() == id) return n;
        throw new AssertionError("item " + id + " not in " + list);
    }

    @Test
    void achievementsFromEverySocietyAppearAndCanBeVerifiedThenResetByAnEdit() throws Exception {
        String csc = faculty("csc"), rac = faculty("rac"), admin = admin();
        long a1 = idOf(send("POST", csc, "/api/faculty/achievements",
                Map.of("name", "Hackathon winner", "type", "STUDENT", "date", "2026-03-03", "amountInr", 1500)));
        long a2 = idOf(send("POST", rac, "/api/faculty/achievements",
                Map.of("name", "Robo league", "type", "PROFESSIONAL", "date", "2026-04-04")));

        JsonNode all = fetch(admin, "/api/admin/achievements");
        assertEquals("PENDING", find(all, a1).get("status").asText());
        assertNotEquals(find(all, a1).get("societyId").asLong(), find(all, a2).get("societyId").asLong());

        mvc.perform(post("/api/admin/reviews/achievements/" + a1).header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("status", "VERIFIED", "remarks", "Looks good"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("VERIFIED"))
                .andExpect(jsonPath("$.remarks").value("Looks good"))
                .andExpect(jsonPath("$.reviewedAt").isNotEmpty());
        assertEquals("VERIFIED", find(fetch(admin, "/api/admin/achievements"), a1).get("status").asText());

        // Editing a verified record means somebody has to look at it again.
        send("PUT", csc, "/api/faculty/achievements/" + a1,
                Map.of("name", "Hackathon winner (corrected)", "type", "STUDENT", "date", "2026-03-03"));
        JsonNode after = find(fetch(admin, "/api/admin/achievements"), a1);
        assertEquals("PENDING", after.get("status").asText());
        assertTrue(after.get("remarks").isNull());
    }

    @Test
    void onlyAdminsCanSeeOrDecide() throws Exception {
        String csc = faculty("csc");
        mvc.perform(get("/api/admin/achievements").header("Authorization", csc)).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/achievements")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/admin/reviews/achievements/1").header("Authorization", csc)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"VERIFIED\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    void decisionsMustBeVerifyOrRejectAndTargetARealItem() throws Exception {
        String csc = faculty("csc"), admin = admin();
        long id = idOf(send("POST", csc, "/api/faculty/achievements",
                Map.of("name", "x", "type", "STUDENT", "date", "2026-01-01")));
        mvc.perform(post("/api/admin/reviews/achievements/" + id).header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"PENDING\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/admin/reviews/achievements/" + id).header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"MAYBE\"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/admin/reviews/achievements/999999").header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"VERIFIED\"}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void appliedAndReceivedGrantsAreSeparateQueues() throws Exception {
        String csc = faculty("csc"), admin = admin();
        long applied = idOf(send("POST", csc, "/api/faculty/grants",
                Map.of("type", "APPLIED", "name", "Seed fund", "appliedDate", "2026-01-05", "amountInr", 20000)));
        long received = idOf(send("POST", csc, "/api/faculty/grants",
                Map.of("type", "RECEIVED", "name", "Innovation grant", "receivedDate", "2026-02-06", "amountInr", 50000)));

        JsonNode a = fetch(admin, "/api/admin/grants?type=APPLIED");
        JsonNode r = fetch(admin, "/api/admin/grants?type=RECEIVED");
        assertEquals("2026-01-05", find(a, applied).get("date").asText());
        assertEquals("2026-02-06", find(r, received).get("date").asText());
        assertThrows(AssertionError.class, () -> find(a, received));

        mvc.perform(post("/api/admin/reviews/grants/" + received).header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"REJECTED\",\"remarks\":\"Sanction letter missing\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("REJECTED"));
    }

    @Test
    void developmentActivitiesGetTheirCollegeYear() throws Exception {
        String csc = faculty("csc"), admin = admin();
        long early = idOf(send("POST", csc, "/api/faculty/development-activities",
                Map.of("quarter", "3", "date", "2027-02-10", "eventName", "Bootcamp")));
        long late = idOf(send("POST", csc, "/api/faculty/development-activities",
                Map.of("quarter", "1", "date", "2026-08-10", "eventName", "Orientation")));
        JsonNode all = fetch(admin, "/api/admin/development-activities");
        assertEquals("2026-27", find(all, early).get("academicYear").asText()); // February belongs to the year that began in June
        assertEquals("2026-27", find(all, late).get("academicYear").asText());
        assertEquals("Q3", find(all, early).get("type").asText());
    }

    @Test
    void memberReportsCountRowsAndSeparateMagicFromScope() throws Exception {
        String rac = faculty("rac"), admin = admin();
        String key = upload(rac, "magic.csv", "text/csv", "Name,Role\nA,M\nB,A\nC,G\n".getBytes());
        long magic = idOf(send("POST", rac, "/api/faculty/records", Map.of(
                "category", "MAGIC_MEMBERS", "academicYear", "2026-27", "fileName", "magic.csv", "fileKey", key,
                "parsedData", java.util.List.of(java.util.List.of("Name", "Role"), java.util.List.of("A", "M"),
                        java.util.List.of("B", "A"), java.util.List.of("C", "G")))));

        JsonNode magicList = fetch(admin, "/api/admin/member-reports?category=MAGIC_MEMBERS");
        assertEquals(3, find(magicList, magic).get("memberCount").asInt()); // header row is not a member
        assertEquals(key, find(magicList, magic).get("fileKey").asText());
        assertThrows(AssertionError.class, () -> find(fetch(admin, "/api/admin/member-reports?category=SCOPE_MEMBERS"), magic));
        mvc.perform(get("/api/admin/member-reports?category=STUDENT_DATA").header("Authorization", admin))
                .andExpect(status().isBadRequest());
    }

    @Test
    void establishmentIsReviewedPerSocietyAndResetWhenTheYearChanges() throws Exception {
        String csc = faculty("csc"), admin = admin();
        JsonNode me = json.readTree(mvc.perform(get("/api/faculty/society").header("Authorization", csc))
                .andReturn().getResponse().getContentAsString());
        long societyId = me.get("id").asLong();
        Map<String, Object> profile = new java.util.HashMap<>();
        profile.put("vision", "v");
        profile.put("mission", "m");
        profile.put("establishmentYear", "2015");
        send("PUT", csc, "/api/faculty/society", profile);

        assertEquals("PENDING", find(fetch(admin, "/api/admin/establishment"), societyId).get("status").asText());
        mvc.perform(post("/api/admin/reviews/establishment/" + societyId).header("Authorization", admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"status\":\"VERIFIED\"}"))
                .andExpect(status().isOk());
        assertEquals("VERIFIED", find(fetch(admin, "/api/admin/establishment"), societyId).get("status").asText());

        profile.put("vision", "a new vision"); // unrelated edit keeps the verification
        send("PUT", csc, "/api/faculty/society", profile);
        assertEquals("VERIFIED", find(fetch(admin, "/api/admin/establishment"), societyId).get("status").asText());

        profile.put("establishmentYear", "2016"); // the fact being verified changed
        send("PUT", csc, "/api/faculty/society", profile);
        assertEquals("PENDING", find(fetch(admin, "/api/admin/establishment"), societyId).get("status").asText());
    }
}
