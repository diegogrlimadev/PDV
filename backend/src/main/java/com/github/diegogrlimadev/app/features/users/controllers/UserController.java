package com.github.diegogrlimadev.app.features.users.controllers;

import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import com.github.diegogrlimadev.app.features.auth.dtos.AuthenticatedUser;
import com.github.diegogrlimadev.app.features.users.dtos.ChangeRoleRequest;
import com.github.diegogrlimadev.app.features.users.dtos.InvitationResponse;
import com.github.diegogrlimadev.app.features.users.dtos.InviteUserRequest;
import com.github.diegogrlimadev.app.features.users.dtos.UserSummary;
import com.github.diegogrlimadev.app.features.users.services.InvitationService;
import com.github.diegogrlimadev.app.features.users.services.UserManagementService;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/users")
@PreAuthorize("hasAuthority('MANAGE_USERS')")
public class UserController {

    private final UserManagementService userService;
    private final InvitationService invitationService;

    public UserController(
            UserManagementService userService,
            InvitationService invitationService) {
        this.userService = userService;
        this.invitationService = invitationService;
    }

    @GetMapping
    public List<UserSummary> list() {
        return userService.list();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public InvitationResponse invite(
            @Valid @RequestBody InviteUserRequest request,
            @AuthenticationPrincipal AuthenticatedUser admin) {
        return invitationService.invite(request, admin.id());
    }

    @PostMapping("/{id}/invitations")
    @ResponseStatus(HttpStatus.CREATED)
    public InvitationResponse resend(@PathVariable UUID id, @AuthenticationPrincipal AuthenticatedUser admin) {
        return invitationService.resend(id, admin.id());
    }

    @PatchMapping("/{id}/role")
    public UserSummary changeRole(
            @PathVariable UUID id,
            @Valid @RequestBody ChangeRoleRequest request,
            @AuthenticationPrincipal AuthenticatedUser admin) {
        return userService.changeRole(id, request.role(), admin.id());
    }

    @PostMapping("/{id}/activate")
    public UserSummary activate(@PathVariable UUID id, @AuthenticationPrincipal AuthenticatedUser admin) {
        return userService.setActive(id, true, admin.id());
    }

    @PostMapping("/{id}/deactivate")
    public UserSummary deactivate(@PathVariable UUID id, @AuthenticationPrincipal AuthenticatedUser admin) {
        return userService.setActive(id, false, admin.id());
    }
}
