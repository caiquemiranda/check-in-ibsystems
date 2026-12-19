package br.com.ibsystems.checkin.location;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.ibsystems.checkin.auth.Role;
import br.com.ibsystems.checkin.support.IntegrationTest;
import br.com.ibsystems.checkin.support.TestRegistry;
import br.com.ibsystems.checkin.support.TestUsers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class AssignmentIntegrationTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    TestUsers testUsers;

    @Autowired
    TestRegistry registry;

    String admin;
    String employeeId;
    String workLocationId;

    @BeforeEach
    void setUp() throws Exception {
        admin = testUsers.bearer(Role.ADMIN);
        employeeId = registry.employee(admin, registry.establishment(admin), "Carlos Souza");
        var clientId = registry.create(admin, "/api/v1/clients", "{\"name\":\"Aeroporto de Salvador\"}");
        workLocationId = registry.create(admin, "/api/v1/work-locations", """
                {"clientId":"%s","name":"Área operacional","addressLine":"Praça Gago Coutinho, s/n",
                 "city":"Salvador","state":"BA","latitude":-12.910994,"longitude":-38.331044,
                 "radiusMeters":300,"validFrom":"2026-01-01"}
                """.formatted(clientId));
    }

    @Test
    void assignsEmployeeAndListsFromBothSides() throws Exception {
        assign("2026-01-05", null)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.employeeName").value("Carlos Souza"))
                .andExpect(jsonPath("$.workLocationName").value("Área operacional"))
                .andExpect(jsonPath("$.clientName").value("Aeroporto de Salvador"))
                .andExpect(jsonPath("$.active").value(true));

        mvc.perform(get("/api/v1/assignments").param("employeeId", employeeId).header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get("/api/v1/assignments")
                        .param("workLocationId", workLocationId)
                        .header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].employeeId").value(employeeId));
    }

    @Test
    void rejectsOverlappingPeriodsButAllowsConsecutiveOnes() throws Exception {
        assign("2026-01-05", "2026-03-31").andExpect(status().isCreated());

        assign("2026-03-01", null)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("overlapping_assignment"));
        assign("2026-04-01", null).andExpect(status().isCreated());
    }

    @Test
    void endsAnAssignment() throws Exception {
        var id = registry.create(admin, "/api/v1/assignments", assignmentJson("2026-01-05", null));

        mvc.perform(post("/api/v1/assignments/" + id + "/end")
                        .header(HttpHeaders.AUTHORIZATION, admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"validUntil\":\"2026-02-28\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.validUntil").value("2026-02-28"))
                .andExpect(jsonPath("$.active").value(false));

        mvc.perform(post("/api/v1/assignments/" + id + "/end")
                        .header(HttpHeaders.AUTHORIZATION, admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"validUntil\":\"2025-12-31\"}"))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("invalid_period"));
    }

    @Test
    void rejectsUnknownReferencesAndMissingFilter() throws Exception {
        employeeId = "00000000-0000-0000-0000-000000000000";
        assign("2026-01-05", null)
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("unknown_employee"));

        mvc.perform(get("/api/v1/assignments").header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("invalid_filter"));
    }

    private ResultActions assign(String validFrom, String validUntil) throws Exception {
        return mvc.perform(post("/api/v1/assignments")
                .header(HttpHeaders.AUTHORIZATION, admin)
                .contentType(MediaType.APPLICATION_JSON)
                .content(assignmentJson(validFrom, validUntil)));
    }

    private String assignmentJson(String validFrom, String validUntil) {
        return """
                {"employeeId":"%s","workLocationId":"%s","validFrom":"%s","validUntil":%s}
                """.formatted(
                        employeeId, workLocationId, validFrom, validUntil == null ? "null" : "\"" + validUntil + "\"");
    }
}
