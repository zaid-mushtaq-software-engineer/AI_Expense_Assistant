package com.expenseassistant.common.exception;

public class InvalidCredentialsException extends RuntimeException {

  private static final String MESSAGE = "Incorrect email or password";

  public InvalidCredentialsException() {
    super(MESSAGE);
  }

  public static String standardMessage() {
    return MESSAGE;
  }
}