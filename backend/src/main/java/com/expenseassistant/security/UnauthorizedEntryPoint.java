package com.expenseassistant.security;

import com.expenseassistant.common.response.ErrorResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import org.springframework.http.MediaType;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

@Component
public class UnauthorizedEntryPoint implements AuthenticationEntryPoint {

  private static final String UNAUTHORIZED = "UNAUTHORIZED";
  private static final String MESSAGE = "Authentication required";

  private final ObjectMapper objectMapper;

  public UnauthorizedEntryPoint(ObjectMapper objectMapper) {
    this.objectMapper = objectMapper;
  }

  @Override
  public void commence(
      HttpServletRequest request,
      HttpServletResponse response,
      AuthenticationException authException)
      throws IOException {
    response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
    response.setContentType(MediaType.APPLICATION_JSON_VALUE);
    ErrorResponse body =
        ErrorResponse.of(
            HttpServletResponse.SC_UNAUTHORIZED,
            UNAUTHORIZED,
            MESSAGE,
            request.getRequestURI(),
            null);
    objectMapper.writeValue(response.getOutputStream(), body);
  }
}