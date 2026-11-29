package com.expenseassistant.config;

import com.expenseassistant.security.JwtProperties;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

@Component
public class JwtSecretStartupValidator {

  private final JwtProperties jwtProperties;

  public JwtSecretStartupValidator(JwtProperties jwtProperties) {
    this.jwtProperties = jwtProperties;
  }

  @EventListener(ApplicationReadyEvent.class)
  public void validateSecret() {
    String secret = jwtProperties.getSecret();
    if (secret == null || secret.length() < 32) {
      throw new IllegalStateException(
          "JWT secret must be at least 32 bytes. Set JWT_SECRET via environment or app.jwt.secret.");
    }
  }
}