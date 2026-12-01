package com.estatehub.crm.repository;

import com.estatehub.crm.entity.AppSetting;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AppSettingRepository extends JpaRepository<AppSetting, Long> {

    List<AppSetting> findAllByOrderBySettingKeyAsc();

    Optional<AppSetting> findBySettingKey(String settingKey);
}
