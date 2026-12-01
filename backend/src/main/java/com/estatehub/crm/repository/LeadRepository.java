package com.estatehub.crm.repository;

import com.estatehub.crm.entity.Lead;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface LeadRepository extends JpaRepository<Lead, Long> {

    Optional<Lead> findByLeadCode(String leadCode);

    boolean existsByLeadCode(String leadCode);

    long countByStatus(String status);

    long countByStatusAndAssignedAgentId(String status, Long agentId);

    long countByAssignedAgentId(Long agentId);

    long countByAssignedAgentIdAndStatus(Long agentId, String status);

    List<Lead> findByCreatedAtBetweenOrderByCreatedAtDesc(LocalDateTime from, LocalDateTime to);

    long countByCreatedAtBetween(LocalDateTime from, LocalDateTime to);

    long countByStatusAndCreatedAtBetween(String status, LocalDateTime from, LocalDateTime to);

    long countByAssignedAgentIdAndStatusAndCreatedAtBetween(Long agentId, String status, LocalDateTime from, LocalDateTime to);

    long countByAssignedAgentIdAndCreatedAtBetween(Long agentId, LocalDateTime from, LocalDateTime to);

    List<Lead> findTop6ByOrderByCreatedAtDesc();

    List<Lead> findTop6ByAssignedAgentIdOrderByCreatedAtDesc(Long agentId);

    @Query(value = "SELECT COALESCE(MAX(CAST(SUBSTRING_INDEX(lead_code, '-', -1) AS UNSIGNED)), 0) FROM leads", nativeQuery = true)
    long findMaxCodeSequence();

    @Query("""
            SELECT l FROM Lead l
            WHERE (:q IS NULL OR LOWER(l.customerName) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(l.leadCode) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR l.phone LIKE CONCAT('%', :q, '%')
                   OR LOWER(COALESCE(l.email, '')) LIKE LOWER(CONCAT('%', :q, '%')))
              AND (:status IS NULL OR l.status = :status)
              AND (:source IS NULL OR l.leadSource = :source)
              AND (:priority IS NULL OR l.priority = :priority)
              AND (:agentId IS NULL OR l.assignedAgent.id = :agentId)
              AND (:type IS NULL OR l.propertyType = :type)
              AND (:from IS NULL OR l.createdAt >= :from)
              AND (:to IS NULL OR l.createdAt <= :to)
            """)
    Page<Lead> search(@Param("q") String q,
                      @Param("status") String status,
                      @Param("source") String source,
                      @Param("priority") String priority,
                      @Param("agentId") Long agentId,
                      @Param("type") String type,
                      @Param("from") LocalDateTime from,
                      @Param("to") LocalDateTime to,
                      Pageable pageable);

    @Query("SELECT l.status, COUNT(l) FROM Lead l GROUP BY l.status")
    List<Object[]> countGroupedByStatus();

    @Query("SELECT l.leadSource, COUNT(l) FROM Lead l GROUP BY l.leadSource ORDER BY COUNT(l) DESC")
    List<Object[]> countGroupedBySource();

    @Query(value = """
            SELECT DATE_FORMAT(created_at, '%Y-%m') AS ym, COUNT(*) AS total
            FROM leads
            WHERE created_at >= :from
            GROUP BY ym
            ORDER BY ym
            """, nativeQuery = true)
    List<Object[]> countMonthlySince(@Param("from") LocalDateTime from);

    @Query(value = """
            SELECT DATE_FORMAT(created_at, '%Y-%m') AS ym, COUNT(*) AS total
            FROM leads
            WHERE created_at >= :from AND assigned_agent_id = :agentId
            GROUP BY ym
            ORDER BY ym
            """, nativeQuery = true)
    List<Object[]> countMonthlyForAgentSince(@Param("from") LocalDateTime from, @Param("agentId") Long agentId);

    @Query("SELECT COUNT(l) FROM Lead l WHERE l.status IN ('NEW','CONTACTED','INTERESTED','SITE_VISIT_SCHEDULED','NEGOTIATION')")
    long countOpenLeads();

    @Query("SELECT COUNT(l) FROM Lead l WHERE l.status IN ('NEW','CONTACTED','INTERESTED','SITE_VISIT_SCHEDULED','NEGOTIATION') AND l.assignedAgent.id = :agentId")
    long countOpenLeadsForAgent(@Param("agentId") Long agentId);
}
