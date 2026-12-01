package com.estatehub.crm.repository;

import com.estatehub.crm.entity.SiteVisit;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface SiteVisitRepository extends JpaRepository<SiteVisit, Long> {

    Optional<SiteVisit> findByVisitCode(String visitCode);

    long countByStatus(String status);

    long countByVisitDateBetween(LocalDateTime from, LocalDateTime to);

    long countByAgentIdAndStatus(Long agentId, String status);

    long countByAgentId(Long agentId);

    long countByCustomerId(Long customerId);

    List<SiteVisit> findByCustomerIdOrderByVisitDateDesc(Long customerId);

    List<SiteVisit> findByVisitDateBetweenOrderByVisitDateAsc(LocalDateTime from, LocalDateTime to);

    List<SiteVisit> findTop5ByVisitDateAfterAndStatusInOrderByVisitDateAsc(LocalDateTime time, List<String> statuses);

    List<SiteVisit> findTop5ByAgentIdAndVisitDateAfterAndStatusInOrderByVisitDateAsc(Long agentId, LocalDateTime time, List<String> statuses);

    @Query(value = "SELECT COALESCE(MAX(CAST(SUBSTRING_INDEX(visit_code, '-', -1) AS UNSIGNED)), 0) FROM site_visits", nativeQuery = true)
    long findMaxCodeSequence();

    @Query("""
            SELECT v FROM SiteVisit v
            WHERE (:q IS NULL OR LOWER(v.visitCode) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(COALESCE(v.remarks, '')) LIKE LOWER(CONCAT('%', :q, '%')))
              AND (:status IS NULL OR v.status = :status)
              AND (:agentId IS NULL OR v.agent.id = :agentId)
              AND (:from IS NULL OR v.visitDate >= :from)
              AND (:to IS NULL OR v.visitDate <= :to)
            """)
    Page<SiteVisit> search(@Param("q") String q,
                           @Param("status") String status,
                           @Param("agentId") Long agentId,
                           @Param("from") LocalDateTime from,
                           @Param("to") LocalDateTime to,
                           Pageable pageable);

    @Query("SELECT v.status, COUNT(v) FROM SiteVisit v GROUP BY v.status")
    List<Object[]> countGroupedByStatus();

    @Query(value = """
            SELECT v.id, v.visit_code, c.full_name, p.title, e.full_name, v.visit_date, v.status, v.rating
            FROM site_visits v
            JOIN customers c ON c.id = v.customer_id
            JOIN properties p ON p.id = v.property_id
            LEFT JOIN employees e ON e.id = v.agent_id
            WHERE v.visit_date BETWEEN :from AND :to
            ORDER BY v.visit_date DESC
            """, nativeQuery = true)
    List<Object[]> findReportRows(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);
}
