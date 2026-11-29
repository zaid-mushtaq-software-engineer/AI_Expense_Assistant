package com.expenseassistant.security;

import com.expenseassistant.user.entity.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Optional;
import javax.crypto.SecretKey;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

    private static final String TOKEN_VERSION_CLAIM = "tv";

    private final JwtProperties jwtProperties;
    private final SecretKey signingKey;

    public JwtService(JwtProperties jwtProperties) {
        this.jwtProperties = jwtProperties;
        this.signingKey = Keys.hmacShaKeyFor(jwtProperties.getSecret().getBytes(StandardCharsets.UTF_8));
    }

    public String generateToken(User user) {
        long now = System.currentTimeMillis();
        long expiresAt = now + jwtProperties.getExpiresIn() * 1000L;
        return Jwts.builder()
                .subject(Long.toString(user.getId()))
                .claim(TOKEN_VERSION_CLAIM, user.getTokenVersion())
                .issuedAt(new Date(now))
                .expiration(new Date(expiresAt))
                .signWith(signingKey)
                .compact();
    }

    public ParsedJwt parseAndValidate(String token) {
        try {
            Claims claims =
                    Jwts.parser()
                            .verifyWith(signingKey)
                            .build()
                            .parseSignedClaims(token)
                            .getPayload();
            long userId = Long.parseLong(claims.getSubject());
            int tokenVersion = claims.get(TOKEN_VERSION_CLAIM, Integer.class);
            return new ParsedJwt(userId, tokenVersion);
        } catch (ExpiredJwtException ex) {
            throw new JwtException("Token expired", ex);
        } catch (JwtException ex) {
            throw ex;
        }
    }

    public long getExpiresInSeconds() {
        return jwtProperties.getExpiresIn();
    }

    public record ParsedJwt(long userId, int tokenVersion) {}

    public Optional<String> extractBearerToken(String authorizationHeader) {
        if (authorizationHeader == null || authorizationHeader.isBlank()) {
            return Optional.empty();
        }
        String prefix = "Bearer ";
        if (!authorizationHeader.regionMatches(true, 0, prefix, 0, prefix.length())) {
            return Optional.empty();
        }
        String token = authorizationHeader.substring(prefix.length()).trim();
        return token.isEmpty() ? Optional.empty() : Optional.of(token);
    }
}