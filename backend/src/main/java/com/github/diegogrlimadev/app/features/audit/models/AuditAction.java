package com.github.diegogrlimadev.app.features.audit.models;


public enum AuditAction {
    LOGIN_FAILED,
    REFRESH_TOKEN_REUSED,
    USER_INVITED,
    INVITATION_RESENT,
    INVITATION_ACCEPTED,
    USER_ROLE_CHANGED,
    USER_ACTIVATED,
    USER_DEACTIVATED
}
