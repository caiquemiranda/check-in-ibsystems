package br.com.ibsystems.checkin.device;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.ibsystems.checkin.auth.Role;
import br.com.ibsystems.checkin.support.IntegrationTest;
import br.com.ibsystems.checkin.support.TestDeviceKeys;
import br.com.ibsystems.checkin.support.TestRegistry;
import br.com.ibsystems.checkin.support.TestRegistry.EmployeeAccount;
import br.com.ibsystems.checkin.support.TestUsers;
import com.jayway.jsonpath.JsonPath;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class DeviceIntegrationTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    TestUsers users;

    @Autowired
    TestRegistry registry;

    String admin;
    EmployeeAccount employee;

    @BeforeEach
    void setUp() throws Exception {
        admin = users.bearer(Role.ADMIN);
        employee = registry.employeeAccount(admin, registry.establishment(admin), "Carla Dias");
    }

    @Test
    void firstDeviceIsActiveAndRegisteringAgainIsIdempotent() throws Exception {
        var keys = TestDeviceKeys.generate();
        var installation = UUID.randomUUID().toString();

        var id = JsonPath.read(
                        register(employee.bearer(), installation, keys.publicKey())
                                .andExpect(status().isCreated())
                                .andExpect(jsonPath("$.status").value("ACTIVE"))
                                .andExpect(jsonPath("$.platform").value("ANDROID"))
                                .andReturn()
                                .getResponse()
                                .getContentAsString(),
                        "$.id")
                .toString();

        register(employee.bearer(), installation, keys.publicKey())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.status").value("ACTIVE"));
        register(employee.bearer(), installation, TestDeviceKeys.generate().publicKey())
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("device_key_mismatch"));
    }

    @Test
    void secondDeviceWaitsForApprovalWhichRevokesThePreviousOne() throws Exception {
        var first = deviceId(
                register(employee.bearer(), "phone-a", TestDeviceKeys.generate().publicKey()));
        var second = deviceId(
                register(employee.bearer(), "phone-b", TestDeviceKeys.generate().publicKey())
                        .andExpect(jsonPath("$.status").value("PENDING")));

        mvc.perform(post("/api/v1/devices/{id}/approve", second).header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACTIVE"));

        mvc.perform(get("/api/v1/devices").param("employeeId", employee.id()).header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk())
                .andExpect(
                        jsonPath("$[?(@.id == '%s')].status".formatted(first)).value("REVOKED"))
                .andExpect(
                        jsonPath("$[?(@.id == '%s')].status".formatted(second)).value("ACTIVE"));

        mvc.perform(post("/api/v1/devices/{id}/approve", first).header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("device_revoked"));
    }

    @Test
    void revokingEndsTheEmployeeSessions() throws Exception {
        var refreshToken = JsonPath.read(
                        mvc.perform(post("/api/v1/auth/login")
                                        .contentType(MediaType.APPLICATION_JSON)
                                        .content("{\"identifier\":\"%s\",\"password\":\"%s\"}"
                                                .formatted(employee.registration(), TestUsers.PASSWORD)))
                                .andReturn()
                                .getResponse()
                                .getContentAsString(),
                        "$.refreshToken")
                .toString();
        var device = deviceId(register(
                employee.bearer(), "lost-phone", TestDeviceKeys.generate().publicKey()));

        mvc.perform(post("/api/v1/devices/{id}/revoke", device).header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("REVOKED"))
                .andExpect(jsonPath("$.revokedAt").isNotEmpty());

        mvc.perform(post("/api/v1/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"refreshToken\":\"%s\"}".formatted(refreshToken)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void rejectsInvalidKeysAndNonEmployees() throws Exception {
        register(employee.bearer(), "phone-x", "bm90LWEta2V5")
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("invalid_public_key"));
        register(employee.bearer(), "phone x", TestDeviceKeys.generate().publicKey())
                .andExpect(status().isBadRequest());
        register(admin, "admin-phone", TestDeviceKeys.generate().publicKey()).andExpect(status().isForbidden());
        register(
                        users.bearer(Role.EMPLOYEE),
                        "orphan",
                        TestDeviceKeys.generate().publicKey())
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("not_an_employee"));
    }

    @Test
    void onlyAdministratorsManageDevices() throws Exception {
        var device = deviceId(
                register(employee.bearer(), "phone-s", TestDeviceKeys.generate().publicKey()));
        var supervisor = users.bearer(Role.SUPERVISOR);

        mvc.perform(get("/api/v1/devices")
                        .param("employeeId", employee.id())
                        .header(HttpHeaders.AUTHORIZATION, supervisor))
                .andExpect(status().isOk());
        mvc.perform(post("/api/v1/devices/{id}/revoke", device).header(HttpHeaders.AUTHORIZATION, supervisor))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/devices")
                        .param("employeeId", employee.id())
                        .header(HttpHeaders.AUTHORIZATION, employee.bearer()))
                .andExpect(status().isForbidden());
    }

    private ResultActions register(String bearer, String installationId, String publicKey) throws Exception {
        return mvc.perform(post("/api/v1/devices")
                .header(HttpHeaders.AUTHORIZATION, bearer)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"installationId":"%s","publicKey":"%s","platform":"ANDROID",
                         "model":"Pixel 8","appVersion":"1.0.0"}
                        """.formatted(installationId, publicKey)));
    }

    private static String deviceId(ResultActions result) throws Exception {
        return JsonPath.read(result.andReturn().getResponse().getContentAsString(), "$.id")
                .toString();
    }
}
