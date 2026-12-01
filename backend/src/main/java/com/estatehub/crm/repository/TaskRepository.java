package com.estatehub.crm.repository;

import com.estatehub.crm.entity.Task;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface TaskRepository extends JpaRepository<Task, Long> {

    long countByStatus(String status);

    long countByDueDateBeforeAndStatusIn(LocalDateTime time, List<String> statuses);

    long countByAssignedToIdAndDueDateBeforeAndStatusIn(Long agentId, LocalDateTime time, List<String> statuses);

    List<Task> findTop4ByDueDateAfterAndStatusInOrderByDueDateAsc(LocalDateTime time, List<String> statuses);

    List<Task> findByDueDateBetweenOrderByDueDateAsc(LocalDateTime from, LocalDateTime to);

    List<Task> findTop4ByAssignedToIdAndDueDateAfterAndStatusInOrderByDueDateAsc(Long agentId, LocalDateTime time, List<String> statuses);

    @Query("""
            SELECT t FROM Task t
            WHERE (:q IS NULL OR LOWER(t.title) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(t.description, '')) LIKE LOWER(CONCAT('%', :q, '%')))
              AND (:status IS NULL OR t.status = :status)
              AND (:priority IS NULL OR t.priority = :priority)
              AND (:agentId IS NULL OR t.assignedTo.id = :agentId)
            """)
    Page<Task> search(@Param("q") String q,
                      @Param("status") String status,
                      @Param("priority") String priority,
                      @Param("agentId") Long agentId,
                      Pageable pageable);

    @Query("SELECT t.status, COUNT(t) FROM Task t GROUP BY t.status")
    List<Object[]> countGroupedByStatus();
}
