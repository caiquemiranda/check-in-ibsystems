package br.com.ibsystems.checkin.punch;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.closeTo;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.hasSize;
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
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;
import java.util.stream.IntStream;
import java.util.stream.LongStream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@IntegrationTest
class PunchIntegrationTest {

    static final String INSIDE = "\"latitude\":-12.937800,\"longitude\":-38.432100,\"accuracyMeters\":12";
    static final String OUTSIDE = "\"latitude\":-12.950000,\"longitude\":-38.440000,\"accuracyMeters\":8";

    @Autowired
    MockMvc mvc;

    @Autowired
    TestUsers users;

    @Autowired
    TestRegistry registry;

    @Autowired
    JdbcTemplate jdbc;

    String admin;
    String establishmentId;
    String workLocationId;
    EmployeeAccount employee;
    String deviceId;

    @BeforeEach
    void setUp() throws Exception {
        admin = users.bearer(Role.ADMIN);
        establishmentId = registry.establishment(admin);
        var clientId = registry.create(admin, "/api/v1/clients", "{\"name\":\"Shopping Paralela\"}");
        workLocationId = registry.create(admin, "/api/v1/work-locations", """
                {"clientId":"%s","name":"Casa de máquinas","addressLine":"Av. Luís Viana, 8544","city":"Salvador",
                 "state":"BA","latitude":-12.9374,"longitude":-38.4318,"radiusMeters":150,"validFrom":"2026-01-01"}
                """.formatted(clientId));
        employee = registry.employeeAccount(admin, establishmentId, "Carlos Souza");
        assign(employee.id());
        deviceId = device(employee.bearer(), "phone-" + UUID.randomUUID());
    }

    @Test
    void recordsSequentialNsrWithChainedHashInsideTheGeofence() throws Exception {
        var first = body(punch(employee.bearer(), deviceId, UUID.randomUUID(), INSIDE, "GRANTED")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nsr").value(1))
                .andExpect(jsonPath("$.flags", empty()))
                .andExpect(jsonPath("$.insideGeofence").value(true))
                .andExpect(jsonPath("$.workLocationName").value("Casa de máquinas"))
                .andExpect(jsonPath("$.clientName").value("Shopping Paralela"))
                .andExpect(jsonPath("$.distanceMeters", closeTo(55.0, 10.0)))
                .andExpect(jsonPath("$.employeeName").value("Carlos Souza"))
                .andExpect(jsonPath("$.timeZone").value("America/Bahia"))
                .andExpect(jsonPath("$.previousHash").value("0".repeat(64))));

        punch(employee.bearer(), deviceId, UUID.randomUUID(), INSIDE, "GRANTED")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nsr").value(2))
                .andExpect(jsonPath("$.previousHash").value(JsonPath.<String>read(first, "$.hash")));

        var local = JsonPath.<String>read(first, "$.localDateTime");
        var punchedAt = Instant.parse(JsonPath.read(first, "$.punchedAt"));
        assertThat(local)
                .startsWith(punchedAt
                        .atZone(ZoneId.of("America/Bahia"))
                        .toLocalDateTime()
                        .toString()
                        .substring(0, 16));
    }

    @Test
    void recordsAndFlagsPunchesOutsideTheGeofenceOrWithoutLocation() throws Exception {
        punch(employee.bearer(), deviceId, UUID.randomUUID(), OUTSIDE, "GRANTED")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.flags", containsInAnyOrder("OUTSIDE_GEOFENCE")))
                .andExpect(jsonPath("$.insideGeofence").value(false))
                .andExpect(jsonPath("$.workLocationName").value("Casa de máquinas"));

        punch(employee.bearer(), deviceId, UUID.randomUUID(), "\"latitude\":null", "DENIED")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.flags", containsInAnyOrder("NO_LOCATION")))
                .andExpect(jsonPath("$.latitude").doesNotExist())
                .andExpect(jsonPath("$.insideGeofence").doesNotExist())
                .andExpect(jsonPath("$.workLocationName").value("Casa de máquinas"));
    }

    @Test
    void flagsMissingAssignmentLowAccuracyMockLocationAndClockDivergence() throws Exception {
        var unassigned = registry.employeeAccount(admin, establishmentId, "Ana Ribeiro");
        var device = device(unassigned.bearer(), "phone-ana");

        mvc.perform(post("/api/v1/punches")
                        .header(HttpHeaders.AUTHORIZATION, unassigned.bearer())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"eventId":"%s","deviceId":"%s","capturedAt":"%s","latitude":-12.9378,
                                 "longitude":-38.4321,"accuracyMeters":250,"locationStatus":"GRANTED","mockLocation":true}
                                """.formatted(
                                        UUID.randomUUID(), device, Instant.now().minus(1, ChronoUnit.HOURS))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath(
                        "$.flags",
                        containsInAnyOrder("NO_ASSIGNMENT", "LOW_ACCURACY", "MOCK_LOCATION", "CLOCK_DIVERGENCE")))
                .andExpect(jsonPath("$.workLocationId").doesNotExist());
    }

    @Test
    void repeatingAnEventReturnsTheOriginalPunch() throws Exception {
        var eventId = UUID.randomUUID();
        var id = JsonPath.<String>read(
                body(punch(employee.bearer(), deviceId, eventId, INSIDE, "GRANTED")
                        .andExpect(status().isCreated())),
                "$.id");

        punch(employee.bearer(), deviceId, eventId, OUTSIDE, "GRANTED")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id))
                .andExpect(jsonPath("$.nsr").value(1))
                .andExpect(jsonPath("$.flags", empty()));

        var other = registry.employeeAccount(admin, establishmentId, "Outro Funcionário");
        punch(other.bearer(), device(other.bearer(), "phone-other"), eventId, INSIDE, "GRANTED")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("event_conflict"));
    }

    @Test
    void acceptsPendingDevicesWithAFlagAndRejectsRevokedOrForeignDevices() throws Exception {
        var pending = device(employee.bearer(), "second-phone");
        punch(employee.bearer(), pending, UUID.randomUUID(), INSIDE, "GRANTED")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.flags", containsInAnyOrder("UNVERIFIED_DEVICE")));

        var other = registry.employeeAccount(admin, establishmentId, "Pedro Lima");
        punch(other.bearer(), deviceId, UUID.randomUUID(), INSIDE, "GRANTED")
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("unknown_device"));

        var otherDevice = device(other.bearer(), "pedro-phone");
        var otherBearer = other.bearer();
        mvc.perform(post("/api/v1/devices/{id}/revoke", otherDevice).header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk());
        punch(otherBearer, otherDevice, UUID.randomUUID(), INSIDE, "GRANTED")
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("device_revoked"));
    }

    @Test
    void listsPunchesForTheEmployeeAndForAdministrators() throws Exception {
        punch(employee.bearer(), deviceId, UUID.randomUUID(), INSIDE, "GRANTED");
        punch(employee.bearer(), deviceId, UUID.randomUUID(), OUTSIDE, "GRANTED");
        var today = LocalDate.now(ZoneId.of("America/Bahia")).toString();

        mvc.perform(get("/api/v1/punches/mine").header(HttpHeaders.AUTHORIZATION, employee.bearer()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[0].nsr").value(2));

        mvc.perform(get("/api/v1/punches")
                        .param("from", today)
                        .param("to", today)
                        .param("establishmentId", establishmentId)
                        .param("flaggedOnly", "true")
                        .header(HttpHeaders.AUTHORIZATION, users.bearer(Role.SUPERVISOR)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.content[0].flags[0]").value("OUTSIDE_GEOFENCE"));

        mvc.perform(get("/api/v1/punches")
                        .param("from", "2026-01-01")
                        .param("to", "2026-12-31")
                        .header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("invalid_period"));
    }

    @Test
    void restrictsEachRouteToItsProfile() throws Exception {
        punch(admin, deviceId, UUID.randomUUID(), INSIDE, "GRANTED").andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/punches")
                        .param("from", "2026-12-01")
                        .param("to", "2026-12-02")
                        .header(HttpHeaders.AUTHORIZATION, employee.bearer()))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/punches/mine").header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isForbidden());
    }

    @Test
    void theDatabaseRejectsAnyChangeToRecordedPunches() throws Exception {
        var id = JsonPath.<String>read(
                body(punch(employee.bearer(), deviceId, UUID.randomUUID(), INSIDE, "GRANTED")), "$.id");

        assertThatThrownBy(() -> jdbc.update("update checkin.time_punches set nsr = 99 where id = ?::uuid", id))
                .isInstanceOf(DataAccessException.class)
                .rootCause()
                .hasMessageContaining("append-only");
        assertThatThrownBy(() -> jdbc.update("delete from checkin.time_punches where id = ?::uuid", id))
                .isInstanceOf(DataAccessException.class)
                .rootCause()
                .hasMessageContaining("append-only");
        assertThatThrownBy(() -> jdbc.execute("truncate checkin.time_punches cascade"))
                .isInstanceOf(DataAccessException.class)
                .rootCause()
                .hasMessageContaining("append-only");
        assertThat(jdbc.queryForObject("select nsr from checkin.time_punches where id = ?::uuid", Long.class, id))
                .isEqualTo(1L);
    }

    @Test
    void keepsTheNsrSequenceGaplessUnderConcurrency() throws Exception {
        var accounts = new ArrayList<EmployeeAccount>();
        var devices = new ArrayList<String>();
        for (int i = 0; i < 8; i++) {
            var account = registry.employeeAccount(admin, establishmentId, "Funcionário " + i);
            accounts.add(account);
            devices.add(device(account.bearer(), "phone-" + i));
        }
        List<Callable<Integer>> tasks = IntStream.range(0, 48)
                .<Callable<Integer>>mapToObj(i -> () -> punch(
                                accounts.get(i % 8).bearer(), devices.get(i % 8), UUID.randomUUID(), INSIDE, "GRANTED")
                        .andReturn()
                        .getResponse()
                        .getStatus())
                .toList();
        try (var executor = Executors.newFixedThreadPool(12)) {
            for (var future : executor.invokeAll(tasks)) {
                assertThat(future.get()).isEqualTo(201);
            }
        }

        var nsrs = jdbc.queryForList(
                "select nsr from checkin.time_punches where establishment_id = ?::uuid order by nsr",
                Long.class,
                establishmentId);
        assertThat(nsrs)
                .containsExactlyElementsOf(LongStream.rangeClosed(1, 48).boxed().toList());
        var brokenLinks = jdbc.queryForObject("""
                select count(*) from checkin.time_punches p
                join checkin.time_punches previous
                  on previous.establishment_id = p.establishment_id and previous.nsr = p.nsr - 1
                where p.establishment_id = ?::uuid and p.previous_hash <> previous.hash
                """, Long.class, establishmentId);
        assertThat(brokenLinks).isZero();
    }

    private void assign(String employeeId) throws Exception {
        registry.create(admin, "/api/v1/assignments", """
                {"employeeId":"%s","workLocationId":"%s","validFrom":"2026-01-01"}
                """.formatted(employeeId, workLocationId));
    }

    private String device(String bearer, String installationId) throws Exception {
        var body = mvc.perform(post("/api/v1/devices")
                        .header(HttpHeaders.AUTHORIZATION, bearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"installationId":"%s","publicKey":"%s","platform":"ANDROID"}
                                """.formatted(
                                installationId, TestDeviceKeys.generate().publicKey())))
                .andReturn()
                .getResponse()
                .getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private ResultActions punch(String bearer, String device, UUID eventId, String location, String status)
            throws Exception {
        return mvc.perform(post("/api/v1/punches")
                .header(HttpHeaders.AUTHORIZATION, bearer)
                .contentType(MediaType.APPLICATION_JSON)
                .content("""
                        {"eventId":"%s","deviceId":"%s","capturedAt":"%s",%s,"locationStatus":"%s"}
                        """.formatted(eventId, device, Instant.now(), location, status)));
    }

    private static String body(ResultActions result) throws Exception {
        return result.andReturn().getResponse().getContentAsString();
    }
}
