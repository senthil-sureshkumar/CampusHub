package com.triumph;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;

import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Shared helpers for the integration tests: one app context, real login, real uploads. */
@SpringBootTest(properties = "app.upload-dir=target/test-uploads")
@AutoConfigureMockMvc
abstract class ApiTestSupport {

    static final byte[] PDF = "%PDF-1.4\n1 0 obj\n<<>>\nendobj\n".getBytes();

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    JsonNode loginBody(String email, String password) throws Exception {
        String body = json.writeValueAsString(Map.of("email", email, "password", password));
        String res = mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(res);
    }

    /** Returns an {@code Authorization} header value. */
    String login(String email, String password) throws Exception {
        return "Bearer " + loginBody(email, password).get("token").asText();
    }

    String faculty(String acronym) throws Exception {
        return login("faculty." + acronym + "@campushub.local", "Faculty@12345");
    }

    String admin() throws Exception {
        return login("admin@campushub.local", "Admin@12345");
    }

    /** Uploads a file as {@code bearer} and returns its key. */
    String upload(String bearer, String name, String type, byte[] bytes) throws Exception {
        String res = mvc.perform(multipart("/api/files").file(new MockMultipartFile("file", name, type, bytes))
                        .header("Authorization", bearer))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(res).get("key").asText();
    }

    long idOf(String responseBody) throws Exception {
        return json.readTree(responseBody).get("id").asLong();
    }
}
