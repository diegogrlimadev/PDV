package com.github.diegogrlimadev.app.features.users.controllers;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import com.github.diegogrlimadev.app.features.users.exceptions.UserOperationException;

@RestControllerAdvice(assignableTypes = { UserController.class, InvitationController.class })
public class UserExceptionHandler {

    @ExceptionHandler(UserOperationException.class)
    public ProblemDetail handleOperation(UserOperationException e) {
        return ProblemDetail.forStatusAndDetail(e.getStatus(), e.getMessage());
    }

    /** Validações da entidade User. */
    @ExceptionHandler(IllegalArgumentException.class)
    public ProblemDetail handleInvalidData(IllegalArgumentException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, e.getMessage());
    }

    /** Dois convites simultâneos para o mesmo e-mail. */
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ProblemDetail handleConflict(DataIntegrityViolationException e) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "Registro em conflito");
    }
}
