package com.expenseassistant.user.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.expenseassistant.support.AuthTestSupport;
import com.expenseassistant.user.repository.UserRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Test
    void register_persistsBcryptHash() throws Exception {
        String email = AuthTestSupport.uniqueEmail();
        mockMvc.perform(
                        post("/api/v1/auth/register")
                                .contentType(APPLICATION_JSON)
                                .content(
                                        """
                                        {
                                          "name": "Asha",
                                          "email": "%s",
                                          "password": "password1"
                                        }
                                        """
                                                .formatted(email)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.user.email").value(email.toLowerCase()));

        var user = userRepository.findByEmail(email.toLowerCase()).orElseThrow();
        assertThat(user.getPasswordHash()).startsWith("$2");
    }

    @Test
    void register_duplicateEmailCaseInsensitive_returns409() throws Exception {
        String email = "DupTest-" + java.util.UUID.randomUUID() + "@Example.com";
        String body =
                """
                { "name": "One", "email": "%s", "password": "password1" }
                """
                        .formatted(email);
        mockMvc.perform(post("/api/v1/auth/register").contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isCreated());
        String duplicateBody =
                """
                { "name": "Two", "email": "%s", "password": "password1" }
                """
                        .formatted(email.toLowerCase());
        mockMvc.perform(post("/api/v1/auth/register").contentType(APPLICATION_JSON).content(duplicateBody))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("EMAIL_ALREADY_EXISTS"));
    }

    @Test
    void register_shortPassword_returns400() throws Exception {
        mockMvc.perform(
                        post("/api/v1/auth/register")
                                .contentType(APPLICATION_JSON)
                                .content(
                                        """
                                        {
                                          "name": "Asha",
                                          "email": "%s",
                                          "password": "short"
                                        }
                                        """
                                                .formatted(AuthTestSupport.uniqueEmail())))
                .andExpect(status().isBadRequest());
    }

    @Test
    void login_wrongPassword_returnsInvalidCredentials() throws Exception {
        String email = AuthTestSupport.uniqueEmail();
        AuthTestSupport.register(mockMvc, objectMapper, email, "password1", "User");
        mockMvc.perform(
                        post("/api/v1/auth/login")
                                .contentType(APPLICATION_JSON)
                                .content(
                                        """
                                        { "email": "%s", "password": "wrongpass" }
                                        """
                                                .formatted(email)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("INVALID_CREDENTIALS"));
    }

    @Test
    void securedEndpoint_withoutToken_returns401Json() throws Exception {
        mockMvc.perform(get("/api/v1/expenses"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("UNAUTHORIZED"));
    }

    @Test
    void logout_invalidatesToken() throws Exception {
        var creds = AuthTestSupport.register(mockMvc, objectMapper);
        String bearer = AuthTestSupport.bearer(creds.accessToken());
        mockMvc.perform(get("/api/v1/expenses").header("Authorization", bearer)).andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/auth/logout").header("Authorization", bearer))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/v1/expenses").header("Authorization", bearer))
                .andExpect(status().isUnauthorized());
    }
}