package com.expenseassistant.security;

import com.expenseassistant.user.entity.User;
import com.expenseassistant.user.repository.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.web.cors.CorsUtils;
import org.springframework.web.filter.OncePerRequestFilter;

public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserRepository userRepository;

    public JwtAuthenticationFilter(JwtService jwtService, UserRepository userRepository) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return CorsUtils.isPreFlightRequest(request);
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        if (SecurityContextHolder.getContext().getAuthentication() != null) {
            filterChain.doFilter(request, response);
            return;
        }

        jwtService
                .extractBearerToken(request.getHeader("Authorization"))
                .ifPresent(
                        token -> {
                            try {
                                JwtService.ParsedJwt parsed = jwtService.parseAndValidate(token);
                                User user = userRepository.findById(parsed.userId()).orElse(null);
                                if (user == null || user.getTokenVersion() != parsed.tokenVersion()) {
                                    return;
                                }
                                UserPrincipal principal = new UserPrincipal(user.getId(), user.getEmail());
                                UsernamePasswordAuthenticationToken authentication =
                                        new UsernamePasswordAuthenticationToken(
                                                principal, null, principal.getAuthorities());
                                authentication.setDetails(
                                        new WebAuthenticationDetailsSource().buildDetails(request));
                                SecurityContextHolder.getContext().setAuthentication(authentication);
                            } catch (Exception ignored) {
                                // Invalid token — leave context empty; entry point handles 401.
                            }
                        });

        filterChain.doFilter(request, response);
    }
}