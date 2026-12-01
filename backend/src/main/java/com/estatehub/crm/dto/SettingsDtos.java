package com.estatehub.crm.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;
import java.util.Map;

public final class SettingsDtos {

    private SettingsDtos() {
    }

    public record SettingResponse(Long id, String key, String value, String description, LocalDateTime updatedAt) {
    }

    public record UpdateSettingsRequest(
            @NotNull(message = "Settings payload is required")
            Map<@NotBlank String, String> settings
    ) {
    }
}
