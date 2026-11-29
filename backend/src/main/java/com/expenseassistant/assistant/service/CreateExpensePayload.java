package com.expenseassistant.assistant.service;

import com.expenseassistant.expense.dto.CreateExpenseRequest;

public record CreateExpensePayload(CreateExpenseRequest request) implements PendingActionPayload {}