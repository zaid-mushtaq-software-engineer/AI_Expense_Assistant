package com.expenseassistant.support;

import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.UUID;
import org.springframework.http.HttpHeaders;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

public final class AuthTestSupport {

    public record AuthCredentials(String accessToken, long userId, String email) {}

    private AuthTestSupport() {}

    public static AuthCredentials register(MockMvc mockMvc, ObjectMapper objectMapper) throws Exception {
        String email = uniqueEmail();
        return register(mockMvc, objectMapper, email, "password1", "Test User");
    }

    public static AuthCredentials register(
            MockMvc mockMvc, ObjectMapper objectMapper, String email, String password, String name)
            throws Exception {
        String json =
                """
                {
                  "name": "%s",
                  "email": "%s",
                  "password": "%s"
                }
                """
                        .formatted(name, email, password);
        MvcResult result =
                mockMvc.perform(
                                post("/api/v1/auth/register")
                                        .contentType(APPLICATION_JSON)
                                        .content(json))
                        .andExpect(status().isCreated())
                        .andReturn();
        JsonNode body = objectMapper.readTree(result.getResponse().getContentAsString());
        return new AuthCredentials(
                body.get("accessToken").asText(),
                body.get("user").get("id").asLong(),
                body.get("user").get("email").asText());
    }

    public static String registerAndGetToken(MockMvc mockMvc, ObjectMapper objectMapper) throws Exception {
        return register(mockMvc, objectMapper).accessToken();
    }

    public static String registerAndGetToken(
            MockMvc mockMvc, ObjectMapper objectMapper, String email, String password, String name)
            throws Exception {
        return register(mockMvc, objectMapper, email, password, name).accessToken();
    }

    public static String loginAndGetToken(
            MockMvc mockMvc, ObjectMapper objectMapper, String email, String password) throws Exception {
        String json =
                """
                { "email": "%s", "password": "%s" }
                """
                        .formatted(email, password);
        MvcResult result =
                mockMvc.perform(
                                post("/api/v1/auth/login").contentType(APPLICATION_JSON).content(json))
                        .andExpect(status().isOk())
                        .andReturn();
        JsonNode body = objectMapper.readTree(result.getResponse().getContentAsString());
        return body.get("accessToken").asText();
    }

    public static String bearer(String accessToken) {
        return "Bearer " + accessToken;
    }

    public static HttpHeaders authHeaders(String accessToken) {
        HttpHeaders headers = new HttpHeaders();
        headers.set(HttpHeaders.AUTHORIZATION, bearer(accessToken));
        return headers;
    }

    public static String uniqueEmail() {
        return "user-" + UUID.randomUUID() + "@example.com";
    }
}