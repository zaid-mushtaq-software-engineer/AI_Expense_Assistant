package com.expenseassistant.security;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.expenseassistant.support.AuthTestSupport;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
class JwtSecurityIntegrationTest {

    private static final String SECRET = "test-jwt-secret-at-least-32-bytes-long!!!";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void expenses_withTamperedJwt_returns401() throws Exception {
        String token = AuthTestSupport.registerAndGetToken(mockMvc, objectMapper);
        String tampered = token.substring(0, token.length() - 4) + "xxxx";

        mockMvc.perform(get("/api/v1/expenses").header("Authorization", "Bearer " + tampered))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("UNAUTHORIZED"));
    }

    @Test
    void expenses_withExpiredJwt_returns401() throws Exception {
        var key = Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8));
        String expired =
                Jwts.builder()
                        .subject("1")
                        .claim("tv", 0)
                        .expiration(Date.from(Instant.now().minusSeconds(120)))
                        .signWith(key)
                        .compact();

        mockMvc.perform(get("/api/v1/expenses").header("Authorization", "Bearer " + expired))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("UNAUTHORIZED"));
    }

    @Test
    void expenses_afterLogout_returns401() throws Exception {
        var creds = AuthTestSupport.register(mockMvc, objectMapper);
        String bearer = AuthTestSupport.bearer(creds.accessToken());

        mockMvc.perform(
                        org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post("/api/v1/auth/logout")
                                .header("Authorization", bearer))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/v1/expenses").header("Authorization", bearer))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error").value("UNAUTHORIZED"));
    }
}