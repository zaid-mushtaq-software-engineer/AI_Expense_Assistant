package com.expenseassistant.common.exception;

public class EmailAlreadyExistsException extends RuntimeException {

  public EmailAlreadyExistsException() {
    super("Email is already registered");
  }
}