package com.expenseassistant.config;

import com.expenseassistant.assistant.service.PendingActionProperties;
import java.util.List;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableConfigurationProperties({
    CorsProperties.class,
    AppProperties.class,
    PendingActionProperties.class,
    RateLimitProperties.class
})
public class CorsFilterConfig {

    private final CorsProperties corsProperties;

    public CorsFilterConfig(CorsProperties corsProperties) {
        this.corsProperties = corsProperties;
    }

    /**
     * Used by Spring Security ({@code http.cors()}) so preflight and error responses include CORS headers.
     */
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        var source = new UrlBasedCorsConfigurationSource();
        var allowedOrigins = corsProperties.getAllowedOrigins();
        if (allowedOrigins.isEmpty()) {
            return source;
        }
        var config = new CorsConfiguration();
        config.setAllowedOrigins(allowedOrigins);
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"));
        config.setAllowedHeaders(List.of("Content-Type", "Authorization"));
        config.setMaxAge(3600L);
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}