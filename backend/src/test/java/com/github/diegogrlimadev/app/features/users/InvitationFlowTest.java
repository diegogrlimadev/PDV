package com.github.diegogrlimadev.app.features.users;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import com.github.diegogrlimadev.app.features.audit.models.AuditAction;
import com.github.diegogrlimadev.app.features.audit.services.AuditService;
import com.github.diegogrlimadev.app.features.auth.services.TokenService;
import com.github.diegogrlimadev.app.features.users.models.Role;
import com.github.diegogrlimadev.app.features.users.models.User;
import com.github.diegogrlimadev.app.features.users.repositories.UserRepository;

import com.jayway.jsonpath.JsonPath;

import jakarta.servlet.http.Cookie;

/** Usa o banco configurado; o @Transactional desfaz tudo ao fim de cada teste. */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class InvitationFlowTest {

    @Autowired
    private MockMvc mvc;
    @Autowired
    private UserRepository users;
    @Autowired
    private TokenService tokens;
    @Autowired
    private AuditService audit;

    private User admin;
    private final String email = "convite-" + UUID.randomUUID() + "@teste.com";

    @BeforeEach
    void createAdmin() {
        admin = persist(Role.ADMIN);
    }

    private User persist(Role role) {
        return users.saveAndFlush(new User("Pessoa de Teste", "u-" + UUID.randomUUID() + "@teste.com", role));
    }

    private Cookie session(User user) {
        return new Cookie("access_token", tokens.createAccessToken(user));
    }

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder request, String body) {
        return request.contentType(MediaType.APPLICATION_JSON).content(body);
    }

    private String inviteBody() {
        return "{\"name\":\"Nova Pessoa\",\"email\":\"" + email + "\",\"role\":\"OPERATOR\"}";
    }

    private String invite() throws Exception {
        String response = mvc.perform(json(post("/api/v1/users"), inviteBody()).cookie(session(admin)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String url = JsonPath.read(response, "$.invitationUrl");
        return url.substring(url.indexOf("#token=") + "#token=".length());
    }

    private static String accept(String token) {
        return "{\"token\":\"" + token + "\",\"password\":\"senha-segura\",\"pin\":\"1234\"}";
    }

    @Test
    void invitedEmployeeDefinesPasswordOnlyOnce() throws Exception {
        String token = invite();

        mvc.perform(json(post("/api/v1/invitations/accept"), accept(token))).andExpect(status().isNoContent());
        mvc.perform(json(post("/api/v1/invitations/accept"), accept(token))).andExpect(status().isBadRequest());
        mvc.perform(json(post("/api/v1/auth/login"),
                "{\"email\":\"" + email + "\",\"password\":\"senha-segura\"}"))
                .andExpect(status().isOk());

        assertThat(audit.latest(0, 100)).extracting(log -> log.action())
                .contains(AuditAction.USER_INVITED, AuditAction.INVITATION_ACCEPTED);
    }

    @Test
    void resendInvalidatesPreviousInvitation() throws Exception {
        String first = invite();
        UUID id = users.findByEmail(email).orElseThrow().getId();

        mvc.perform(post("/api/v1/users/" + id + "/invitations").cookie(session(admin)))
                .andExpect(status().isCreated());
        mvc.perform(json(post("/api/v1/invitations/accept"), accept(first))).andExpect(status().isBadRequest());
        mvc.perform(json(post("/api/v1/users"), inviteBody()).cookie(session(admin)))
                .andExpect(status().isConflict());
    }

    @Test
    void onlyAdminManagesUsersAndReadsAudit() throws Exception {
        for (Role role : new Role[] { Role.OPERATOR, Role.MANAGER }) {
            Cookie cookie = session(persist(role));
            mvc.perform(json(post("/api/v1/users"), inviteBody()).cookie(cookie)).andExpect(status().isForbidden());
            mvc.perform(get("/api/v1/users").cookie(cookie)).andExpect(status().isForbidden());
            mvc.perform(get("/api/v1/audit-logs").cookie(cookie)).andExpect(status().isForbidden());
        }
        mvc.perform(get("/api/v1/users")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/audit-logs").cookie(session(admin))).andExpect(status().isOk());
    }

    @Test
    void roleChangeAndDeactivationApplyImmediately() throws Exception {
        User other = persist(Role.ADMIN);
        Cookie oldSession = session(other);

        mvc.perform(json(patch("/api/v1/users/" + other.getId() + "/role"), "{\"role\":\"MANAGER\"}")
                .cookie(session(admin))).andExpect(status().isOk());
        mvc.perform(get("/api/v1/users").cookie(oldSession)).andExpect(status().isForbidden());

        mvc.perform(post("/api/v1/users/" + other.getId() + "/deactivate").cookie(session(admin)))
                .andExpect(status().isOk());
        mvc.perform(get("/api/v1/auth/me").cookie(oldSession)).andExpect(status().isUnauthorized());

        mvc.perform(post("/api/v1/users/" + admin.getId() + "/deactivate").cookie(session(admin)))
                .andExpect(status().isConflict());

        assertThat(audit.latest(0, 100)).filteredOn(log -> log.action() == AuditAction.USER_ROLE_CHANGED)
                .anySatisfy(log -> assertThat(log.data()).containsEntry("before", "ADMIN")
                        .containsEntry("after", "MANAGER"));
    }

    @Test
    void failedLoginIsAudited() throws Exception {
        mvc.perform(json(post("/api/v1/auth/login"),
                "{\"email\":\"" + email + "\",\"password\":\"errada\"}"))
                .andExpect(status().isUnauthorized());

        assertThat(audit.latest(0, 100))
                .anySatisfy(log -> assertThat(log.data()).containsEntry("email", email));
    }
}
