package com.estatehub.crm.repository;

import com.estatehub.crm.entity.Deal;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface DealRepository extends JpaRepository<Deal, Long> {

    Optional<Deal> findByDealCode(String dealCode);

    long countByStatus(String status);

    long countByAgentId(Long agentId);

    long countByAgentIdAndStatus(Long agentId, String status);

    long countByCustomerId(Long customerId);

    List<Deal> findByCustomerIdOrderByCreatedAtDesc(Long customerId);

    long countByClosedDateBetweenAndStatus(LocalDate from, LocalDate to, String status);

    List<Deal> findTop5ByOrderByCreatedAtDesc();

    List<Deal> findByCreatedAtBetweenOrderByCreatedAtDesc(java.time.LocalDateTime from, java.time.LocalDateTime to);

    List<Deal> findByClosedDateBetweenOrderByClosedDateDesc(LocalDate from, LocalDate to);

    List<Deal> findByPropertyIdAndStatusIn(Long propertyId, List<String> statuses);

    boolean existsByPropertyIdAndStatusIn(Long propertyId, List<String> statuses);

    boolean existsByPropertyId(Long propertyId);

    @Query(value = "SELECT COALESCE(MAX(CAST(SUBSTRING_INDEX(deal_code, '-', -1) AS UNSIGNED)), 0) FROM deals", nativeQuery = true)
    long findMaxCodeSequence();

    @Query("""
            SELECT d FROM Deal d
            WHERE (:q IS NULL OR LOWER(d.title) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(d.dealCode) LIKE LOWER(CONCAT('%', :q, '%')))
              AND (:status IS NULL OR d.status = :status)
              AND (:agentId IS NULL OR d.agent.id = :agentId)
              AND (:from IS NULL OR d.createdAt >= :from)
              AND (:to IS NULL OR d.createdAt <= :to)
            """)
    Page<Deal> search(@Param("q") String q,
                      @Param("status") String status,
                      @Param("agentId") Long agentId,
                      @Param("from") java.time.LocalDateTime from,
                      @Param("to") java.time.LocalDateTime to,
                      Pageable pageable);

    @Query("SELECT d.status, COUNT(d) FROM Deal d GROUP BY d.status")
    List<Object[]> countGroupedByStatus();

    @Query("SELECT COALESCE(SUM(d.dealValue), 0) FROM Deal d WHERE d.status = 'CLOSED_WON'")
    BigDecimal sumClosedWonValue();

    @Query("SELECT COALESCE(SUM(d.dealValue), 0) FROM Deal d WHERE d.status = 'CLOSED_WON' AND d.agent.id = :agentId")
    BigDecimal sumClosedWonValueForAgent(@Param("agentId") Long agentId);

    @Query("SELECT COALESCE(SUM(d.dealValue), 0) FROM Deal d WHERE d.status IN ('NEW','NEGOTIATION','AGREEMENT')")
    BigDecimal sumOpenPipelineValue();

    @Query("SELECT COALESCE(SUM(d.dealValue), 0) FROM Deal d WHERE d.status IN ('NEW','NEGOTIATION','AGREEMENT') AND d.agent.id = :agentId")
    BigDecimal sumOpenPipelineValueForAgent(@Param("agentId") Long agentId);

    @Query(value = """
            SELECT DATE_FORMAT(closed_date, '%Y-%m') AS ym, SUM(deal_value) AS revenue, COUNT(*) AS deals
            FROM deals
            WHERE status = 'CLOSED_WON' AND closed_date IS NOT NULL AND closed_date >= :from
            GROUP BY ym
            ORDER BY ym
            """, nativeQuery = true)
    List<Object[]> monthlyRevenueSince(@Param("from") LocalDate from);

    @Query(value = """
            SELECT DATE_FORMAT(closed_date, '%Y-%m') AS ym, SUM(deal_value) AS revenue, COUNT(*) AS deals
            FROM deals
            WHERE status = 'CLOSED_WON' AND closed_date IS NOT NULL AND closed_date >= :from AND agent_id = :agentId
            GROUP BY ym
            ORDER BY ym
            """, nativeQuery = true)
    List<Object[]> monthlyRevenueForAgentSince(@Param("from") LocalDate from, @Param("agentId") Long agentId);

    @Query(value = """
            SELECT e.id, e.full_name,
                   (SELECT COUNT(*) FROM leads l WHERE l.assigned_agent_id = e.id) AS total_leads,
                   (SELECT COUNT(*) FROM leads l WHERE l.assigned_agent_id = e.id AND l.status = 'CONVERTED') AS converted_leads,
                   (SELECT COUNT(*) FROM site_visits v WHERE v.agent_id = e.id) AS site_visits,
                   (SELECT COUNT(*) FROM deals d WHERE d.agent_id = e.id AND d.status = 'CLOSED_WON') AS deals_won,
                   (SELECT COALESCE(SUM(d.deal_value), 0) FROM deals d WHERE d.agent_id = e.id AND d.status = 'CLOSED_WON') AS revenue
            FROM employees e
            WHERE e.status = 'ACTIVE'
            ORDER BY revenue DESC, total_leads DESC
            """, nativeQuery = true)
    List<Object[]> agentPerformance();
}
