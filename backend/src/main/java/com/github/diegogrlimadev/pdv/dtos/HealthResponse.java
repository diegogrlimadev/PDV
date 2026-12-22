package com.github.diegogrlimadev.pdv.dtos;

import java.time.Instant;

public record HealthResponse(
        String status,
        String application,
        String version,
        Instant timestamp) {
}
