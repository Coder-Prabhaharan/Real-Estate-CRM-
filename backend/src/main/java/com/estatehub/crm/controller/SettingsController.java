package com.estatehub.crm.controller;

import com.estatehub.crm.common.ApiResponse;
import com.estatehub.crm.dto.SettingsDtos;
import com.estatehub.crm.service.SettingsService;
import jakarta.validation.Valid;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/settings")
@PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
public class SettingsController {

    private final SettingsService settingsService;

    public SettingsController(SettingsService settingsService) {
        this.settingsService = settingsService;
    }

    @GetMapping
    public ApiResponse<List<SettingsDtos.SettingResponse>> all() {
        return ApiResponse.ok(settingsService.all());
    }

    @PutMapping
    @PreAuthorize("hasRole('SUPER_ADMIN')")
    public ApiResponse<List<SettingsDtos.SettingResponse>> update(
            @Valid @RequestBody SettingsDtos.UpdateSettingsRequest request) {
        return ApiResponse.ok("Settings saved", settingsService.update(request.settings()));
    }
}
