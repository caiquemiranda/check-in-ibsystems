package br.com.ibsystems.checkin.shared.web;

import org.springframework.http.HttpStatus;

public class BusinessRuleException extends RuntimeException {

    private final HttpStatus status;
    private final String code;

    private BusinessRuleException(HttpStatus status, String code, String detail) {
        super(detail);
        this.status = status;
        this.code = code;
    }

    public static BusinessRuleException conflict(String code, String detail) {
        return new BusinessRuleException(HttpStatus.CONFLICT, code, detail);
    }

    public static BusinessRuleException unprocessable(String code, String detail) {
        return new BusinessRuleException(HttpStatus.UNPROCESSABLE_CONTENT, code, detail);
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getCode() {
        return code;
    }
}
