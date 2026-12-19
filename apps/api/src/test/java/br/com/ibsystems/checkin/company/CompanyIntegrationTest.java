package br.com.ibsystems.checkin.company;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.com.ibsystems.checkin.auth.Role;
import br.com.ibsystems.checkin.support.IntegrationTest;
import br.com.ibsystems.checkin.support.TestCnpj;
import br.com.ibsystems.checkin.support.TestUsers;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@IntegrationTest
class CompanyIntegrationTest {

    @Autowired
    MockMvc mvc;

    @Autowired
    TestUsers testUsers;

    String admin;

    @BeforeEach
    void setUp() throws Exception {
        admin = testUsers.bearer(Role.ADMIN);
    }

    @Test
    void createsAndUpdatesCompany() throws Exception {
        var cnpj = TestCnpj.random();
        var location = mvc.perform(post("/api/v1/companies")
                        .header(HttpHeaders.AUTHORIZATION, admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(companyJson("IBSystems Tecnologia Ltda", formatted(cnpj))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.cnpj").value(cnpj))
                .andExpect(jsonPath("$.status").value("ACTIVE"))
                .andReturn()
                .getResponse()
                .getHeader(HttpHeaders.LOCATION);

        mvc.perform(put(location)
                        .header(HttpHeaders.AUTHORIZATION, admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"legalName":"IBSystems Ltda","tradeName":"IBSystems","status":"INACTIVE"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.legalName").value("IBSystems Ltda"))
                .andExpect(jsonPath("$.status").value("INACTIVE"));
    }

    @Test
    void rejectsDuplicateCnpj() throws Exception {
        var cnpj = TestCnpj.random();
        createCompany(cnpj);

        mvc.perform(post("/api/v1/companies")
                        .header(HttpHeaders.AUTHORIZATION, admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(companyJson("Outra empresa", cnpj)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("duplicate_cnpj"));
    }

    @Test
    void reportsInvalidFields() throws Exception {
        mvc.perform(post("/api/v1/companies")
                        .header(HttpHeaders.AUTHORIZATION, admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(companyJson("", "11222333000100")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("validation_error"))
                .andExpect(jsonPath("$.errors.cnpj").value("CNPJ inválido."))
                .andExpect(jsonPath("$.errors.legalName").exists());
    }

    @Test
    void restrictsWritesToAdministrators() throws Exception {
        var supervisor = testUsers.bearer(Role.SUPERVISOR);
        var employee = testUsers.bearer(Role.EMPLOYEE);

        mvc.perform(get("/api/v1/companies").header(HttpHeaders.AUTHORIZATION, supervisor))
                .andExpect(status().isOk());
        mvc.perform(post("/api/v1/companies")
                        .header(HttpHeaders.AUTHORIZATION, supervisor)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(companyJson("Empresa", TestCnpj.random())))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/companies").header(HttpHeaders.AUTHORIZATION, employee))
                .andExpect(status().isForbidden());
    }

    @Test
    void managesEstablishmentsOfACompany() throws Exception {
        var companyId = createCompany(TestCnpj.random());

        var body = mvc.perform(post("/api/v1/establishments")
                        .header(HttpHeaders.AUTHORIZATION, admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(establishmentJson(companyId, "Matriz Salvador", "ba", "41500-300")))
                .andExpect(status().isCreated())
                .andExpect(header().exists(HttpHeaders.LOCATION))
                .andExpect(jsonPath("$.state").value("BA"))
                .andExpect(jsonPath("$.postalCode").value("41500300"))
                .andExpect(jsonPath("$.timeZone").value("America/Bahia"))
                .andReturn()
                .getResponse()
                .getContentAsString();
        String id = JsonPath.read(body, "$.id");

        mvc.perform(get("/api/v1/establishments")
                        .param("companyId", companyId)
                        .header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(id));
    }

    @Test
    void rejectsEstablishmentOfUnknownCompanyOrInvalidState() throws Exception {
        mvc.perform(post("/api/v1/establishments")
                        .header(HttpHeaders.AUTHORIZATION, admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(establishmentJson("00000000-0000-0000-0000-000000000000", "Filial", "BA", null)))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("unknown_company"));

        mvc.perform(post("/api/v1/establishments")
                        .header(HttpHeaders.AUTHORIZATION, admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(establishmentJson(createCompany(TestCnpj.random()), "Filial", "XX", null)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.state").value("UF inválida."));
    }

    @Test
    void answersNotFoundForUnknownCompany() throws Exception {
        mvc.perform(get("/api/v1/companies/00000000-0000-0000-0000-000000000000")
                        .header(HttpHeaders.AUTHORIZATION, admin))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("not_found"));
    }

    private String createCompany(String cnpj) throws Exception {
        var body = mvc.perform(post("/api/v1/companies")
                        .header(HttpHeaders.AUTHORIZATION, admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(companyJson("Empresa de Teste", cnpj)))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private static String companyJson(String legalName, String cnpj) {
        return """
                {"legalName":"%s","cnpj":"%s"}
                """.formatted(legalName, cnpj);
    }

    private static String establishmentJson(String companyId, String name, String state, String postalCode) {
        return """
                {"companyId":"%s","name":"%s","addressLine":"Av. Tancredo Neves, 1000","city":"Salvador",
                 "state":"%s","postalCode":%s,"timeZone":"America/Bahia"}
                """.formatted(companyId, name, state, postalCode == null ? "null" : "\"" + postalCode + "\"");
    }

    private static String formatted(String cnpj) {
        return "%s.%s.%s/%s-%s"
                .formatted(
                        cnpj.substring(0, 2),
                        cnpj.substring(2, 5),
                        cnpj.substring(5, 8),
                        cnpj.substring(8, 12),
                        cnpj.substring(12));
    }
}
