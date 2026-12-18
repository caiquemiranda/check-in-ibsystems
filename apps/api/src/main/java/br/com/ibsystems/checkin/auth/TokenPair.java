package br.com.ibsystems.checkin.auth;

public record TokenPair(String accessToken, String refreshToken, long expiresIn) {}
