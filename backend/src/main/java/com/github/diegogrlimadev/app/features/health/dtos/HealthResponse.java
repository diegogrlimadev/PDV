package com.github.diegogrlimadev.app.features.health.dtos;

import java.time.Instant;

public record HealthResponse(
        String status,
        String application,
        String version,
        Instant timestamp) {
}
