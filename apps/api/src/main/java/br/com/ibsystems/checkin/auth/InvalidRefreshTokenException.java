package br.com.ibsystems.checkin.auth;

public class InvalidRefreshTokenException extends RuntimeException {

    InvalidRefreshTokenException() {
        super("Invalid refresh token");
    }
}
