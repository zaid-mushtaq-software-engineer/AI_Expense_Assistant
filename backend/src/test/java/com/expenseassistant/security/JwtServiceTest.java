package com.expenseassistant.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.expenseassistant.user.entity.User;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class JwtServiceTest {

    private static final String SECRET = "test-jwt-secret-at-least-32-bytes-long!!!";

    private JwtService jwtService;

    @BeforeEach
    void setUp() {
        JwtProperties props = new JwtProperties();
        props.setSecret(SECRET);
        props.setExpiresIn(3600);
        jwtService = new JwtService(props);
    }

    @Test
    void generateAndParse_containsUserIdAndTokenVersion() {
        User user = new User("Test", "t@example.com", "hash");
        user.setTokenVersion(3);
        org.springframework.test.util.ReflectionTestUtils.setField(user, "id", 42L);

        String token = jwtService.generateToken(user);
        JwtService.ParsedJwt parsed = jwtService.parseAndValidate(token);
        assertThat(parsed.userId()).isEqualTo(42L);
        assertThat(parsed.tokenVersion()).isEqualTo(3);
    }

    @Test
    void parse_tamperedTokenFails() {
        User user = new User("Test", "t@example.com", "hash");
        org.springframework.test.util.ReflectionTestUtils.setField(user, "id", 1L);
        String token = jwtService.generateToken(user);
        String tampered = token.substring(0, token.length() - 3) + "xxx";
        assertThatThrownBy(() -> jwtService.parseAndValidate(tampered)).isInstanceOf(Exception.class);
    }

    @Test
    void parse_expiredTokenFails() {
        var key = Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8));
        String expired =
                Jwts.builder()
                        .subject("1")
                        .claim("tv", 0)
                        .expiration(Date.from(Instant.now().minusSeconds(60)))
                        .signWith(key)
                        .compact();
        assertThatThrownBy(() -> jwtService.parseAndValidate(expired)).isInstanceOf(Exception.class);
    }
}