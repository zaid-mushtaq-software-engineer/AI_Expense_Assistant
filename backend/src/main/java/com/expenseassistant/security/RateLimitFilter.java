package com.expenseassistant.security;

import com.expenseassistant.common.response.ErrorResponse;
import com.expenseassistant.config.RateLimitProperties;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

public class RateLimitFilter extends OncePerRequestFilter {

    private static final String RATE_LIMIT_ERROR = "RATE_LIMIT_EXCEEDED";
    private static final String RATE_LIMIT_MESSAGE = "Too many requests. Please try again later.";

    private final RateLimitProperties properties;
    private final InMemoryRateLimiter rateLimiter;
    private final ObjectMapper objectMapper;

    public RateLimitFilter(
            RateLimitProperties properties, InMemoryRateLimiter rateLimiter, ObjectMapper objectMapper) {
        this.properties = properties;
        this.rateLimiter = rateLimiter;
        this.objectMapper = objectMapper;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (!properties.isEnabled()) {
            chain.doFilter(request, response);
            return;
        }

        String path = request.getRequestURI();
        String method = request.getMethod();

        if (isAuthTarget(path, method)) {
            String clientKey = "auth:" + clientIp(request);
            if (!rateLimiter.tryAcquire(
                    clientKey, properties.getAuthMaxRequests(), properties.getAuthWindowSeconds())) {
                writeTooManyRequests(request, response);
                return;
            }
        } else if (path.startsWith("/api/v1/assistant/") && HttpMethod.POST.matches(method)) {
            String subject = rateLimitSubject(request);
            if (!rateLimiter.tryAcquire(
                    "assistant:" + subject,
                    properties.getAssistantMaxRequests(),
                    properties.getAssistantWindowSeconds())) {
                writeTooManyRequests(request, response);
                return;
            }
        }

        chain.doFilter(request, response);
    }

    private static boolean isAuthTarget(String path, String method) {
        return HttpMethod.POST.matches(method)
                && (path.equals("/api/v1/auth/login") || path.equals("/api/v1/auth/register"));
    }

    private String rateLimitSubject(HttpServletRequest request) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof UserPrincipal principal) {
            return "user:" + principal.getId();
        }
        return "ip:" + clientIp(request);
    }

    private void writeTooManyRequests(HttpServletRequest request, HttpServletResponse response) throws IOException {
        response.setStatus(429);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        ErrorResponse body =
                ErrorResponse.of(429, RATE_LIMIT_ERROR, RATE_LIMIT_MESSAGE, request.getRequestURI(), null);
        objectMapper.writeValue(response.getOutputStream(), body);
    }

    private static String clientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            int comma = forwarded.indexOf(',');
            return (comma > 0 ? forwarded.substring(0, comma) : forwarded).trim();
        }
        return request.getRemoteAddr();
    }
}