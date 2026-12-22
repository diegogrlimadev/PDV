package com.github.diegogrlimadev.controllers;

import java.time.Instant;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/health")
public class HealthController {


    public record HealthResponse(
        String status,
        String application,
        String version,
        Instant timestamp
    ) {
    }
}

