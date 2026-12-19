package br.com.ibsystems.checkin.shared.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

@ConfigurationProperties("checkin.cors")
record CorsProperties(@DefaultValue List<String> allowedOrigins) {

    List<String> origins() {
        return allowedOrigins.stream()
                .map(String::trim)
                .filter(origin -> !origin.isEmpty())
                .toList();
    }
}
