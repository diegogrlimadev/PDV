package com.github.diegogrlimadev.app.features.health.controllers;

import java.time.Instant;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.github.diegogrlimadev.app.features.health.dtos.HealthResponse;

@RestController
@RequestMapping("/api/v1/health")
public class HealthController {

    @GetMapping
    public HealthResponse health() {
        return new HealthResponse(
                "up",
                "PDV",
                "1.0",
                Instant.now());
    }
}
