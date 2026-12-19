package br.com.ibsystems.checkin.location;

import br.com.ibsystems.checkin.shared.domain.ActivityStatus;
import br.com.ibsystems.checkin.shared.validation.CnpjNumber;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.net.URI;
import java.util.List;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/clients")
@Tag(name = "Clientes")
@PreAuthorize("hasAnyRole('ADMIN', 'SUPERVISOR')")
class ClientController {

    private final LocationService service;

    ClientController(LocationService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista os clientes")
    List<ClientResponse> list() {
        return service.listClients().stream().map(ClientResponse::from).toList();
    }

    @GetMapping("/{id}")
    @Operation(summary = "Detalha um cliente")
    ClientResponse get(@PathVariable UUID id) {
        return ClientResponse.from(service.getClient(id));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Cadastra um cliente")
    ResponseEntity<ClientResponse> create(@Valid @RequestBody CreateClientRequest request) {
        var client = service.createClient(request.name(), request.cnpj());
        return ResponseEntity.created(URI.create("/api/v1/clients/" + client.getId()))
                .body(ClientResponse.from(client));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Atualiza um cliente")
    ClientResponse update(@PathVariable UUID id, @Valid @RequestBody UpdateClientRequest request) {
        return ClientResponse.from(service.updateClient(id, request.name(), request.cnpj(), request.status()));
    }

    record CreateClientRequest(
            @NotBlank @Size(max = 160) String name,
            @CnpjNumber String cnpj) {}

    record UpdateClientRequest(
            @NotBlank @Size(max = 160) String name,
            @CnpjNumber String cnpj,
            @NotNull ActivityStatus status) {}

    record ClientResponse(UUID id, String name, String cnpj, ActivityStatus status) {

        static ClientResponse from(Client client) {
            return new ClientResponse(client.getId(), client.getName(), client.getCnpj(), client.getStatus());
        }
    }
}
