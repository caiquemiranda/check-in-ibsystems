package br.com.ibsystems.checkin.punch;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.Clock;
import java.time.Instant;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/time")
@Tag(name = "Marcações")
class ServerTimeController {

    private final Clock clock;

    ServerTimeController(Clock clock) {
        this.clock = clock;
    }

    @GetMapping
    @Operation(summary = "Horário oficial do servidor, usado pelo aplicativo como referência para marcações offline")
    ServerTime now() {
        return new ServerTime(clock.instant());
    }

    record ServerTime(Instant serverTime) {}
}
