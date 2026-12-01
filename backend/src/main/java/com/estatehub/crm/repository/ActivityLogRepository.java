package com.estatehub.crm.repository;

import com.estatehub.crm.entity.ActivityLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ActivityLogRepository extends JpaRepository<ActivityLog, Long> {

    List<ActivityLog> findTop8ByOrderByCreatedAtDesc();

    List<ActivityLog> findTop8ByUserIdOrderByCreatedAtDesc(Long userId);

    Page<ActivityLog> findAllByOrderByCreatedAtDesc(Pageable pageable);
}
