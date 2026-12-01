package com.estatehub.crm.service;

import com.estatehub.crm.dto.SettingsDtos;
import com.estatehub.crm.entity.AppSetting;
import com.estatehub.crm.repository.AppSettingRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
public class SettingsService {

    private final AppSettingRepository appSettingRepository;
    private final ActivityLogService activityLogService;

    public SettingsService(AppSettingRepository appSettingRepository, ActivityLogService activityLogService) {
        this.appSettingRepository = appSettingRepository;
        this.activityLogService = activityLogService;
    }

    @Transactional(readOnly = true)
    public List<SettingsDtos.SettingResponse> all() {
        return appSettingRepository.findAllByOrderBySettingKeyAsc().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public List<SettingsDtos.SettingResponse> update(Map<String, String> updates) {
        for (Map.Entry<String, String> entry : updates.entrySet()) {
            AppSetting setting = appSettingRepository.findBySettingKey(entry.getKey())
                    .orElseGet(() -> {
                        AppSetting created = new AppSetting();
                        created.setSettingKey(entry.getKey());
                        created.setDescription("Custom setting");
                        return created;
                    });
            setting.setSettingValue(entry.getValue() == null ? "" : entry.getValue().trim());
            appSettingRepository.save(setting);
        }
        activityLogService.log("UPDATE", "SETTINGS", null, "Updated " + updates.size() + " system settings.");
        return all();
    }

    private SettingsDtos.SettingResponse toResponse(AppSetting setting) {
        return new SettingsDtos.SettingResponse(setting.getId(), setting.getSettingKey(),
                setting.getSettingValue(), setting.getDescription(), setting.getUpdatedAt());
    }
}
