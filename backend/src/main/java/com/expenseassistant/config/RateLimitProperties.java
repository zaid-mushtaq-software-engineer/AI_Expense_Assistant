package com.expenseassistant.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.rate-limit")
public class RateLimitProperties {

    private boolean enabled = true;
    private int authMaxRequests = 30;
    private int authWindowSeconds = 60;
    private int assistantMaxRequests = 40;
    private int assistantWindowSeconds = 60;

    public boolean isEnabled() {
        return enabled;
    }

    public void setEnabled(boolean enabled) {
        this.enabled = enabled;
    }

    public int getAuthMaxRequests() {
        return authMaxRequests;
    }

    public void setAuthMaxRequests(int authMaxRequests) {
        this.authMaxRequests = authMaxRequests;
    }

    public int getAuthWindowSeconds() {
        return authWindowSeconds;
    }

    public void setAuthWindowSeconds(int authWindowSeconds) {
        this.authWindowSeconds = authWindowSeconds;
    }

    public int getAssistantMaxRequests() {
        return assistantMaxRequests;
    }

    public void setAssistantMaxRequests(int assistantMaxRequests) {
        this.assistantMaxRequests = assistantMaxRequests;
    }

    public int getAssistantWindowSeconds() {
        return assistantWindowSeconds;
    }

    public void setAssistantWindowSeconds(int assistantWindowSeconds) {
        this.assistantWindowSeconds = assistantWindowSeconds;
    }
}