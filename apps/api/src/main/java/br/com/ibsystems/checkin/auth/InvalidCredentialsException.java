package br.com.ibsystems.checkin.auth;

public class InvalidCredentialsException extends RuntimeException {

    InvalidCredentialsException() {
        super("Invalid credentials");
    }
}
