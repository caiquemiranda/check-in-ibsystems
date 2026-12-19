package br.com.ibsystems.checkin.employee;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.ibsystems.checkin.auth.Role;
import br.com.ibsystems.checkin.support.IntegrationTest;
import br.com.ibsystems.checkin.support.TestCpf;
import br.com.ibsystems.checkin.support.TestPis;
import br.com.ibsystems.checkin.support.TestRegistry;
import br.com.ibsystems.checkin.support.TestUsers;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@IntegrationTest
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class EmployeeIntegrationTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    TestUsers testUsers;

    @Autowired
    TestRegistry registry;

    String admin;
    String establishmentId;

    @BeforeEach
    void setUp() throws Exception {
        admin = testUsers.bearer(Role.ADMIN);
        establishmentId = registry.establishment(admin);
    }

    @Test
    void createsEmployeeWithAccessToTheApp() throws Exception {
        var cpf = TestCpf.random();
        var registration = "M" + System.nanoTime();

        mvc.perform(post("/api/v1/employees")
                        .header(HttpHeaders.AUTHORIZATION, admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(employeeJson(cpf, registration, TestPis.random(), TestUsers.PASSWORD)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.cpf").value(cpf))
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        var token = testUsers.bearerFor(registration, TestUsers.PASSWORD);
        mvc.perform(get("/api/v1/auth/me").header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Carlos Souza"))
                .andExpect(jsonPath("$.registration").value(registration))
                .andExpect(jsonPath("$.roles[0]").value("EMPLOYEE"));
    }

    @Test
    void rejectsDuplicatesAndWeakPasswords() throws Exception {
        var cpf = TestCpf.random();
        var pis = TestPis.random();
        createEmployee(cpf, "D" + System.nanoTime(), pis);

        mvc.perform(post("/api/v1/employees")
                        .header(HttpHeaders.AUTHORIZATION, admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(employeeJson(cpf, "D" + System.nanoTime(), null, TestUsers.PASSWORD)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("duplicate_cpf"));
        mvc.perform(post("/api/v1/employees")
                        .header(HttpHeaders.AUTHORIZATION, admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(employeeJson(TestCpf.random(), "D" + System.nanoTime(), pis, TestUsers.PASSWORD)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("duplicate_pis"));
        mvc.perform(post("/api/v1/employees")
                        .header(HttpHeaders.AUTHORIZATION, admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(employeeJson(TestCpf.random(), "D" + System.nanoTime(), null, "fraca")))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("weak_password"))
                .andExpect(jsonPath("$.violations").isArray());
    }

    @Test
    void validatesDocumentsAndReferences() throws Exception {
        mvc.perform(post("/api/v1/employees")
                        .header(HttpHeaders.AUTHORIZATION, admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(employeeJson("12345678900", "V1", "12045678904", TestUsers.PASSWORD)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.cpf").value("CPF inválido."))
                .andExpect(jsonPath("$.errors.pis").value("PIS inválido."));

        establishmentId = "00000000-0000-0000-0000-000000000000";
        mvc.perform(post("/api/v1/employees")
                        .header(HttpHeaders.AUTHORIZATION, admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(employeeJson(TestCpf.random(), "V" + System.nanoTime(), null, TestUsers.PASSWORD)))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("unknown_establishment"));
    }

    @Test
    void searchesByNameWithPagination() throws Exception {
        var unique = "Zuleide" + System.nanoTime();
        registry.employee(admin, establishmentId, unique + " Andrade");
        registry.employee(admin, establishmentId, unique + " Borges");
        registry.employee(admin, establishmentId, unique + " Costa");

        mvc.perform(get("/api/v1/employees")
                        .param("search", unique.toLowerCase())
                        .param("size", "2")
                        .header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(3))
                .andExpect(jsonPath("$.totalPages").value(2))
                .andExpect(jsonPath("$.content.length()").value(2))
                .andExpect(jsonPath("$.content[0].fullName").value(unique + " Andrade"));
    }

    @Test
    @Order(1)
    void listsWithoutSearchTermAndFiltersByEstablishmentAndStatus() throws Exception {
        registry.employee(admin, establishmentId, "Rita Moura");
        registry.employee(admin, establishmentId, "Saulo Neri");

        mvc.perform(get("/api/v1/employees").header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk());
        mvc.perform(get("/api/v1/employees")
                        .param("establishmentId", establishmentId)
                        .param("status", "ACTIVE")
                        .header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.content[0].fullName").value("Rita Moura"));
        mvc.perform(get("/api/v1/employees")
                        .param("search", "  ")
                        .param("establishmentId", establishmentId)
                        .param("status", "INACTIVE")
                        .header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    @Test
    void deactivationBlocksLoginAndReactivationRestoresIt() throws Exception {
        var registration = "A" + System.nanoTime();
        var id = createEmployee(TestCpf.random(), registration, null);

        mvc.perform(put("/api/v1/employees/" + id)
                        .header(HttpHeaders.AUTHORIZATION, admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateJson(registration, "INACTIVE")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("INACTIVE"));
        mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"%s\",\"password\":\"%s\"}"
                                .formatted(registration, TestUsers.PASSWORD)))
                .andExpect(status().isUnauthorized());

        mvc.perform(put("/api/v1/employees/" + id)
                        .header(HttpHeaders.AUTHORIZATION, admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(updateJson(registration, "ACTIVE")))
                .andExpect(status().isOk());
        testUsers.bearerFor(registration, TestUsers.PASSWORD);
    }

    @Test
    void resetsPasswordAndRevokesSessions() throws Exception {
        var registration = "P" + System.nanoTime();
        var id = createEmployee(TestCpf.random(), registration, null);
        var login = mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"%s\",\"password\":\"%s\"}"
                                .formatted(registration, TestUsers.PASSWORD)))
                .andReturn()
                .getResponse()
                .getContentAsString();
        String refreshToken = JsonPath.read(login, "$.refreshToken");

        mvc.perform(put("/api/v1/employees/" + id + "/password")
                        .header(HttpHeaders.AUTHORIZATION, admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"password\":\"NovaSenha2027\"}"))
                .andExpect(status().isNoContent());

        mvc.perform(post("/api/v1/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"%s\"}".formatted(refreshToken)))
                .andExpect(status().isUnauthorized());
        testUsers.bearerFor(registration, "NovaSenha2027");
    }

    @Test
    void allowsSupervisorsToReadButNotToWrite() throws Exception {
        var supervisor = testUsers.bearer(Role.SUPERVISOR);

        mvc.perform(get("/api/v1/employees").header(HttpHeaders.AUTHORIZATION, supervisor))
                .andExpect(status().isOk());
        mvc.perform(post("/api/v1/employees")
                        .header(HttpHeaders.AUTHORIZATION, supervisor)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(employeeJson(TestCpf.random(), "S" + System.nanoTime(), null, TestUsers.PASSWORD)))
                .andExpect(status().isForbidden());
    }

    private String createEmployee(String cpf, String registration, String pis) throws Exception {
        return registry.create(admin, "/api/v1/employees", employeeJson(cpf, registration, pis, TestUsers.PASSWORD));
    }

    private String employeeJson(String cpf, String registration, String pis, String password) {
        return """
                {"fullName":"Carlos Souza","cpf":"%s","registration":"%s","pis":%s,"jobTitle":"Técnico de campo",
                 "department":"Operações","admissionDate":"2026-03-02","establishmentId":"%s",
                 "initialPassword":"%s"}
                """.formatted(cpf, registration, pis == null ? "null" : "\"" + pis + "\"", establishmentId, password);
    }

    private String updateJson(String registration, String status) {
        return """
                {"fullName":"Carlos Souza","registration":"%s","jobTitle":"Técnico de campo",
                 "admissionDate":"2026-03-02","establishmentId":"%s","status":"%s"}
                """.formatted(registration, establishmentId, status);
    }
}
