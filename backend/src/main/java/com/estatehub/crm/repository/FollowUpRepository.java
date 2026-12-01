package com.estatehub.crm.repository;

import com.estatehub.crm.entity.FollowUp;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface FollowUpRepository extends JpaRepository<FollowUp, Long> {

    long countByStatus(String status);

    long countByFollowUpDateBetweenAndStatusIn(LocalDateTime from, LocalDateTime to, List<String> statuses);

    long countByAssignedToIdAndFollowUpDateBetweenAndStatusIn(Long agentId, LocalDateTime from, LocalDateTime to, List<String> statuses);

    long countByFollowUpDateBeforeAndStatusIn(LocalDateTime time, List<String> statuses);

    long countByAssignedToIdAndFollowUpDateBeforeAndStatusIn(Long agentId, LocalDateTime time, List<String> statuses);

    List<FollowUp> findTop6ByFollowUpDateAfterAndStatusInOrderByFollowUpDateAsc(LocalDateTime time, List<String> statuses);

    List<FollowUp> findTop6ByAssignedToIdAndFollowUpDateAfterAndStatusInOrderByFollowUpDateAsc(Long agentId, LocalDateTime time, List<String> statuses);

    List<FollowUp> findByFollowUpDateBetweenOrderByFollowUpDateAsc(LocalDateTime from, LocalDateTime to);

    List<FollowUp> findByAssignedToIdAndFollowUpDateBetweenOrderByFollowUpDateAsc(Long agentId, LocalDateTime from, LocalDateTime to);

    List<FollowUp> findByLeadIdOrderByFollowUpDateDesc(Long leadId);

    List<FollowUp> findByCustomerIdOrderByFollowUpDateDesc(Long customerId);

    @Query("""
            SELECT f FROM FollowUp f
            WHERE (:q IS NULL OR LOWER(f.title) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(f.description, '')) LIKE LOWER(CONCAT('%', :q, '%')))
              AND (:status IS NULL OR f.status = :status)
              AND (:type IS NULL OR f.followUpType = :type)
              AND (:agentId IS NULL OR f.assignedTo.id = :agentId)
              AND (:from IS NULL OR f.followUpDate >= :from)
              AND (:to IS NULL OR f.followUpDate <= :to)
            """)
    Page<FollowUp> search(@Param("q") String q,
                          @Param("status") String status,
                          @Param("type") String type,
                          @Param("agentId") Long agentId,
                          @Param("from") LocalDateTime from,
                          @Param("to") LocalDateTime to,
                          Pageable pageable);

    @Query("SELECT f.status, COUNT(f) FROM FollowUp f GROUP BY f.status")
    List<Object[]> countGroupedByStatus();
}
