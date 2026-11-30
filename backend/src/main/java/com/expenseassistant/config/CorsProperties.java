package com.expenseassistant.config;

import java.util.ArrayList;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.cors")
public class CorsProperties {

    private List<String> allowedOrigins = new ArrayList<>();

    public List<String> getAllowedOrigins() {
        return allowedOrigins;
    }

    public void setAllowedOrigins(List<String> allowedOrigins) {
        this.allowedOrigins = new ArrayList<>();
        if (allowedOrigins == null) {
            return;
        }
        for (String entry : allowedOrigins) {
            if (entry == null || entry.isBlank()) {
                continue;
            }
            for (String part : entry.split(",")) {
                String trimmed = part.trim();
                if (!trimmed.isEmpty()) {
                    this.allowedOrigins.add(trimmed);
                }
            }
        }
    }
}