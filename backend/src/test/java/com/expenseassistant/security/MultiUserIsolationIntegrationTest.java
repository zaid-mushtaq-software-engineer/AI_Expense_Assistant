package com.expenseassistant.security;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.expenseassistant.common.exception.ResourceNotFoundException;

import com.expenseassistant.assistant.service.CreateExpensePayload;
import com.expenseassistant.assistant.service.PendingActionService;
import com.expenseassistant.assistant.service.PendingActionType;
import com.expenseassistant.conversation.service.ConversationService;
import com.expenseassistant.expense.dto.CreateExpenseRequest;
import com.expenseassistant.expense.entity.ExpenseCategory;
import com.expenseassistant.support.AuthTestSupport;
import com.expenseassistant.support.AuthTestSupport.AuthCredentials;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
class MultiUserIsolationIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private ConversationService conversationService;

    @Autowired
    private PendingActionService pendingActionService;

    @Test
    void userBCannotAccessUserAConversation() throws Exception {
        AuthCredentials userA = AuthTestSupport.register(mockMvc, objectMapper);
        AuthCredentials userB = AuthTestSupport.register(mockMvc, objectMapper);

        var conversation = conversationService.getOwnedOrCreate(userA.userId(), null);
        Long conversationId = conversation.getId();

        mockMvc.perform(get("/api/v1/conversations/" + conversationId)
                        .header("Authorization", AuthTestSupport.bearer(userB.accessToken())))
                .andExpect(status().isNotFound());

        mockMvc.perform(get("/api/v1/conversations/" + conversationId + "/messages")
                        .header("Authorization", AuthTestSupport.bearer(userB.accessToken())))
                .andExpect(status().isNotFound());
    }

    @Test
    void userBCannotConfirmUserAPendingAction() throws Exception {
        AuthCredentials userA = AuthTestSupport.register(mockMvc, objectMapper);
        AuthCredentials userB = AuthTestSupport.register(mockMvc, objectMapper);

        CreateExpenseRequest request = new CreateExpenseRequest(
                new BigDecimal("99.00"), ExpenseCategory.FOOD, "Tea", LocalDate.now().minusDays(1));
        UUID actionId = pendingActionService
                .create(
                        userA.userId(),
                        null,
                        PendingActionType.CREATE_EXPENSE,
                        new CreateExpensePayload(request),
                        "Add?")
                .id();

        assertThatThrownBy(() -> pendingActionService.confirm(userB.userId(), actionId))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void userBCannotReadUserAExpenseById() throws Exception {
        AuthCredentials userA = AuthTestSupport.register(mockMvc, objectMapper);
        AuthCredentials userB = AuthTestSupport.register(mockMvc, objectMapper);
        String tokenA = AuthTestSupport.bearer(userA.accessToken());

        LocalDate expenseDate = LocalDate.now().minusDays(1);
        String createJson =
                """
                {
                  "amount": 12.50,
                  "category": "FOOD",
                  "description": "isolation snack",
                  "expenseDate": "%s"
                }
                """
                        .formatted(expenseDate);

        MvcResult createResult = mockMvc.perform(post("/api/v1/expenses")
                        .header("Authorization", tokenA)
                        .contentType(APPLICATION_JSON)
                        .content(createJson))
                .andExpect(status().isCreated())
                .andReturn();

        long expenseId = objectMapper.readTree(createResult.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(get("/api/v1/expenses/" + expenseId)
                        .header("Authorization", AuthTestSupport.bearer(userB.accessToken())))
                .andExpect(status().isNotFound());
    }
}