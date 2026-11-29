package com.expenseassistant.analytics;

import static org.hamcrest.Matchers.closeTo;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.expenseassistant.support.AuthTestSupport;
import com.expenseassistant.support.AuthTestSupport.AuthCredentials;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
class AnalyticsApiLifecycleTest {

    private static final String EXPENSES = "/api/v1/expenses";
    private static final String ANALYTICS = "/api/v1/analytics";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    void analyticsIsolationAndAggregates() throws Exception {
        AuthCredentials user1 = AuthTestSupport.register(mockMvc, objectMapper);
        AuthCredentials user2 = AuthTestSupport.register(mockMvc, objectMapper);
        String token1 = AuthTestSupport.bearer(user1.accessToken());
        String token2 = AuthTestSupport.bearer(user2.accessToken());

        LocalDate d1 = LocalDate.of(2026, 10, 5);
        LocalDate d2 = LocalDate.of(2026, 10, 15);
        LocalDate from = LocalDate.of(2026, 10, 1);
        LocalDate to = LocalDate.of(2026, 10, 31);

        createExpense(token1, "400.00", "FOOD", "lunch", d1);
        createExpense(token1, "600.00", "BILLS", "power", d2);
        createExpense(token2, "9999.00", "FOOD", "other user", d1);

        mockMvc.perform(get(ANALYTICS + "/total")
                        .header("Authorization", token1)
                        .queryParam("from", from.toString())
                        .queryParam("to", to.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalAmount").value(1000.00))
                .andExpect(jsonPath("$.expenseCount").value(2));

        mockMvc.perform(get(ANALYTICS + "/by-category")
                        .header("Authorization", token1)
                        .queryParam("from", from.toString())
                        .queryParam("to", to.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.categories[0].category").value("BILLS"))
                .andExpect(jsonPath("$.categories[0].percentage").value(60.00))
                .andExpect(jsonPath("$.categories[1].category").value("FOOD"))
                .andExpect(jsonPath("$.categories[1].percentage").value(40.00));

        mockMvc.perform(get(ANALYTICS + "/highest-category")
                        .header("Authorization", token1)
                        .queryParam("from", from.toString())
                        .queryParam("to", to.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.category").value("BILLS"))
                .andExpect(jsonPath("$.amount").value(600.00));

        mockMvc.perform(get(ANALYTICS + "/report")
                        .header("Authorization", token1)
                        .queryParam("from", from.toString())
                        .queryParam("to", to.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.averagePerDay").value(closeTo(32.26, 0.01)))
                .andExpect(jsonPath("$.topExpenses.length()").value(2))
                .andExpect(jsonPath("$.highestCategory").value("BILLS"));

        mockMvc.perform(get(ANALYTICS + "/total")
                        .header("Authorization", token2)
                        .queryParam("from", from.toString())
                        .queryParam("to", to.toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalAmount").value(9999.00))
                .andExpect(jsonPath("$.expenseCount").value(1));
    }

    private void createExpense(String bearer, String amount, String category, String description, LocalDate date)
            throws Exception {
        String body =
                """
                {
                  "amount": %s,
                  "category": "%s",
                  "description": "%s",
                  "expenseDate": "%s"
                }
                """
                        .formatted(amount, category, description, date);
        mockMvc.perform(post(EXPENSES).header("Authorization", bearer).contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isCreated());
    }
}