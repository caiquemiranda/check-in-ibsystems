package br.com.ibsystems.checkin.shared.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
class OpenApiConfig {

    @Bean
    OpenAPI checkinOpenApi(@Value("${checkin.version:dev}") String version) {
        return new OpenAPI()
                .info(new Info()
                        .title("Check-in IBSystems API")
                        .description("REP-P para registro eletrônico de ponto")
                        .version(version)
                        .license(new License().name("MIT")));
    }
}
