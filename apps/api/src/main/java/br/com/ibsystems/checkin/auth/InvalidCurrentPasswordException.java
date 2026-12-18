package br.com.ibsystems.checkin.auth;

public class InvalidCurrentPasswordException extends RuntimeException {

    InvalidCurrentPasswordException() {
        super("Current password does not match");
    }
}
