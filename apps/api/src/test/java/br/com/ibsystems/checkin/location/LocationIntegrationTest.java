package br.com.ibsystems.checkin.location;

import static org.hamcrest.Matchers.closeTo;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.ibsystems.checkin.auth.Role;
import br.com.ibsystems.checkin.support.IntegrationTest;
import br.com.ibsystems.checkin.support.TestCnpj;
import br.com.ibsystems.checkin.support.TestRegistry;
import br.com.ibsystems.checkin.support.TestUsers;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@IntegrationTest
class LocationIntegrationTest {

    private static final double AIRPORT_LATITUDE = -12.910994;
    private static final double AIRPORT_LONGITUDE = -38.331044;

    @Autowired
    MockMvc mvc;

    @Autowired
    TestUsers testUsers;

    @Autowired
    TestRegistry registry;

    String admin;

    @BeforeEach
    void setUp() throws Exception {
        admin = testUsers.bearer(Role.ADMIN);
    }

    @Test
    void createsClientAndRejectsDuplicateCnpj() throws Exception {
        var cnpj = TestCnpj.random();
        registry.create(admin, "/api/v1/clients", clientJson("Aeroporto de Salvador", cnpj));

        mvc.perform(post("/api/v1/clients")
                        .header(HttpHeaders.AUTHORIZATION, admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(clientJson("Outro cliente", cnpj)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("duplicate_cnpj"));
    }

    @Test
    void registersWorkLocationWithRadiusAndValidity() throws Exception {
        var clientId = registry.create(admin, "/api/v1/clients", clientJson("Aeroporto de Salvador", null));

        var id = registry.create(admin, "/api/v1/work-locations", locationJson(clientId, 300, "2026-01-01", null));

        mvc.perform(get("/api/v1/work-locations").param("clientId", clientId).header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(id))
                .andExpect(jsonPath("$[0].latitude").value(AIRPORT_LATITUDE))
                .andExpect(jsonPath("$[0].radiusMeters").value(300))
                .andExpect(jsonPath("$[0].state").value("BA"));
    }

    @Test
    void evaluatesGeofenceWithPostgis() throws Exception {
        var clientId = registry.create(admin, "/api/v1/clients", clientJson("Aeroporto de Salvador", null));
        var id = registry.create(admin, "/api/v1/work-locations", locationJson(clientId, 300, "2026-01-01", null));

        mvc.perform(get("/api/v1/work-locations/" + id + "/geofence")
                        .param("latitude", String.valueOf(AIRPORT_LATITUDE + 0.0018))
                        .param("longitude", String.valueOf(AIRPORT_LONGITUDE))
                        .header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.distanceMeters", closeTo(199.0, 2.0)))
                .andExpect(jsonPath("$.inside").value(true));

        mvc.perform(get("/api/v1/work-locations/" + id + "/geofence")
                        .param("latitude", String.valueOf(AIRPORT_LATITUDE + 0.01))
                        .param("longitude", String.valueOf(AIRPORT_LONGITUDE))
                        .header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.distanceMeters", closeTo(1105.0, 5.0)))
                .andExpect(jsonPath("$.inside").value(false));
    }

    @Test
    void updatesRadiusAndMovesTheCenter() throws Exception {
        var clientId = registry.create(admin, "/api/v1/clients", clientJson("Cliente industrial A", null));
        var id = registry.create(admin, "/api/v1/work-locations", locationJson(clientId, 300, "2026-01-01", null));

        mvc.perform(put("/api/v1/work-locations/" + id)
                        .header(HttpHeaders.AUTHORIZATION, admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Planta industrial","addressLine":"Via Atlântica, 500","city":"Camaçari",
                                 "state":"BA","latitude":-12.697,"longitude":-38.324,"radiusMeters":200,
                                 "validFrom":"2026-01-01","status":"ACTIVE"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.radiusMeters").value(200));

        mvc.perform(get("/api/v1/work-locations/" + id + "/geofence")
                        .param("latitude", "-12.697")
                        .param("longitude", "-38.324")
                        .header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(jsonPath("$.distanceMeters", closeTo(0.0, 0.5)))
                .andExpect(jsonPath("$.inside").value(true));
    }

    @Test
    void rejectsInvalidRadiusCoordinatesAndPeriod() throws Exception {
        var clientId = registry.create(admin, "/api/v1/clients", clientJson("Obra temporária", null));

        mvc.perform(post("/api/v1/work-locations")
                        .header(HttpHeaders.AUTHORIZATION, admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(locationJson(clientId, 5, "2026-01-01", null)
                                .replace("\"latitude\":" + AIRPORT_LATITUDE, "\"latitude\":-95")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.radiusMeters").exists())
                .andExpect(jsonPath("$.errors.latitude").exists());

        mvc.perform(post("/api/v1/work-locations")
                        .header(HttpHeaders.AUTHORIZATION, admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(locationJson(clientId, 100, "2026-06-01", "2026-05-31")))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("invalid_period"));
    }

    @Test
    void forbidsEmployees() throws Exception {
        var employee = testUsers.bearer(Role.EMPLOYEE);

        mvc.perform(get("/api/v1/clients").header(HttpHeaders.AUTHORIZATION, employee))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/work-locations").header(HttpHeaders.AUTHORIZATION, employee))
                .andExpect(status().isForbidden());
    }

    private static String clientJson(String name, String cnpj) {
        return """
                {"name":"%s","cnpj":%s}
                """.formatted(name, cnpj == null ? "null" : "\"" + cnpj + "\"");
    }

    private static String locationJson(String clientId, int radius, String validFrom, String validUntil) {
        return """
                {"clientId":"%s","name":"Área operacional","addressLine":"Praça Gago Coutinho, s/n",
                 "city":"Salvador","state":"ba","latitude":%s,"longitude":%s,"radiusMeters":%d,
                 "validFrom":"%s","validUntil":%s}
                """.formatted(
                        clientId,
                        AIRPORT_LATITUDE,
                        AIRPORT_LONGITUDE,
                        radius,
                        validFrom,
                        validUntil == null ? "null" : "\"" + validUntil + "\"");
    }
}
