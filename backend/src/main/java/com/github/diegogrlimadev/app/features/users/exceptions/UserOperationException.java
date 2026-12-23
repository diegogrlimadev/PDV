package com.github.diegogrlimadev.app.features.users.exceptions;

import org.springframework.http.HttpStatus;

/** Regra de negócio violada; o status diz como responder. */
public class UserOperationException extends RuntimeException {

    private final HttpStatus status;

    public UserOperationException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
