package br.com.ibsystems.checkin.support;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.test.web.servlet.MockMvc;

@Component
public class TestRegistry {

    private final MockMvc mvc;

    TestRegistry(MockMvc mvc) {
        this.mvc = mvc;
    }

    public String establishment(String admin) throws Exception {
        var companyId = create(admin, "/api/v1/companies", """
                {"legalName":"Empresa de Teste","cnpj":"%s"}
                """.formatted(TestCnpj.random()));
        return create(admin, "/api/v1/establishments", """
                {"companyId":"%s","name":"Matriz","addressLine":"Rua A, 1","city":"Salvador",
                 "state":"BA","timeZone":"America/Bahia"}
                """.formatted(companyId));
    }

    public String employee(String admin, String establishmentId, String fullName) throws Exception {
        return create(admin, "/api/v1/employees", """
                {"fullName":"%s","cpf":"%s","registration":"R%d","jobTitle":"Técnico",
                 "admissionDate":"2026-01-05","establishmentId":"%s","initialPassword":"%s"}
                """.formatted(
                        fullName, TestCpf.random(), System.nanoTime(), establishmentId, TestUsers.PASSWORD));
    }

    public String create(String admin, String path, String json) throws Exception {
        var body = mvc.perform(post(path)
                        .header(HttpHeaders.AUTHORIZATION, admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return JsonPath.read(body, "$.id");
    }
}
