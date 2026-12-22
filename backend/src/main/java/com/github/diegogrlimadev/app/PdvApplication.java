package com.github.diegogrlimadev.app;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.security.autoconfigure.UserDetailsServiceAutoConfiguration;

// O login usa a tabela users: dispensa o usuário em memória criado pelo Spring Boot
@SpringBootApplication(exclude = UserDetailsServiceAutoConfiguration.class)
public class PdvApplication {

	public static void main(String[] args) {
		SpringApplication.run(PdvApplication.class, args);
	}

}
