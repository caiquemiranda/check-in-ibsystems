package br.com.ibsystems.checkin.auth;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("checkin.bootstrap.admin")
record AdminBootstrapProperties(String cpf, String name, String password) {

    boolean isConfigured() {
        return cpf != null && !cpf.isBlank() && password != null && !password.isBlank();
    }
}
