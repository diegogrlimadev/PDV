package com.github.diegogrlimadev.app.features.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import com.github.diegogrlimadev.app.features.users.models.Role;
import com.github.diegogrlimadev.app.features.users.models.User;
import com.github.diegogrlimadev.app.features.users.repositories.UserRepository;
import com.github.diegogrlimadev.app.features.users.services.PasswordHasher;

import jakarta.servlet.http.Cookie;

/** Usa o banco configurado; o @Transactional desfaz tudo ao fim de cada teste. */
@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class AuthFlowTest {

    private static final String PASSWORD = "senha-de-teste";

    @Autowired
    private MockMvc mvc;
    @Autowired
    private UserRepository users;
    @Autowired
    private PasswordHasher hasher;

    private final String email = "auth-" + UUID.randomUUID() + "@teste.com";
    private User user;

    @BeforeEach
    void createUser() {
        user = new User("Usuário de Teste", email, Role.MANAGER);
        user.definePasswordHash(hasher.hash(PASSWORD));
        users.saveAndFlush(user);
    }

    private MvcResult login(String password, int expectedStatus) throws Exception {
        return mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}"))
                .andExpect(status().is(expectedStatus))
                .andReturn();
    }

    @Test
    void loginSetsHttpOnlyCookiesAndGrantsAccess() throws Exception {
        MvcResult result = login(PASSWORD, 200);

        assertThat(result.getResponse().getHeaders("Set-Cookie"))
                .hasSize(2)
                .allSatisfy(c -> assertThat(c).contains("HttpOnly", "Secure", "SameSite=Strict"));
        assertThat(result.getResponse().getContentAsString()).doesNotContain("token", "password");

        mvc.perform(get("/api/v1/auth/me").cookie(result.getResponse().getCookie("access_token")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("MANAGER"));
    }

    @Test
    void rejectsWrongPasswordInactiveUserAndMissingOrForgedToken() throws Exception {
        login("senha-errada", 401);
        mvc.perform(get("/api/v1/auth/me")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/auth/me").cookie(new Cookie("access_token", "falso")))
                .andExpect(status().isUnauthorized());

        user.deactivate();
        users.saveAndFlush(user);
        login(PASSWORD, 401);
    }

    @Test
    void refreshRotatesAndReuseRevokesEverySession() throws Exception {
        Cookie first = login(PASSWORD, 200).getResponse().getCookie("refresh_token");

        Cookie second = mvc.perform(post("/api/v1/auth/refresh").cookie(first))
                .andExpect(status().isOk())
                .andReturn().getResponse().getCookie("refresh_token");
        assertThat(second.getValue()).isNotEqualTo(first.getValue());

        mvc.perform(post("/api/v1/auth/refresh").cookie(first)).andExpect(status().isUnauthorized());
    }

    @Test
    void logoutInvalidatesRefreshToken() throws Exception {
        Cookie refresh = login(PASSWORD, 200).getResponse().getCookie("refresh_token");

        mvc.perform(post("/api/v1/auth/logout").cookie(refresh)).andExpect(status().isNoContent());
        mvc.perform(post("/api/v1/auth/refresh").cookie(refresh)).andExpect(status().isUnauthorized());
    }
}
