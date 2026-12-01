package com.estatehub.crm.repository;

import com.estatehub.crm.entity.Customer;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface CustomerRepository extends JpaRepository<Customer, Long> {

    Optional<Customer> findByCustomerCode(String customerCode);

    Optional<Customer> findByLeadId(Long leadId);

    boolean existsByLeadId(Long leadId);

    boolean existsByCustomerCode(String customerCode);

    List<Customer> findByCreatedAtBetweenOrderByCreatedAtDesc(LocalDateTime from, LocalDateTime to);

    long countByStatus(String status);

    long countByCustomerType(String customerType);

    long countByCreatedAtBetween(LocalDateTime from, LocalDateTime to);

    long countByAssignedAgentId(Long agentId);

    @Query(value = "SELECT COALESCE(MAX(CAST(SUBSTRING_INDEX(customer_code, '-', -1) AS UNSIGNED)), 0) FROM customers", nativeQuery = true)
    long findMaxCodeSequence();

    @Query("""
            SELECT c FROM Customer c
            WHERE (:q IS NULL OR LOWER(c.fullName) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(c.customerCode) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR c.phone LIKE CONCAT('%', :q, '%')
                   OR LOWER(COALESCE(c.email, '')) LIKE LOWER(CONCAT('%', :q, '%')))
              AND (:type IS NULL OR c.customerType = :type)
              AND (:status IS NULL OR c.status = :status)
              AND (:city IS NULL OR LOWER(c.city) = LOWER(:city))
              AND (:agentId IS NULL OR c.assignedAgent.id = :agentId)
            """)
    Page<Customer> search(@Param("q") String q,
                          @Param("type") String type,
                          @Param("status") String status,
                          @Param("city") String city,
                          @Param("agentId") Long agentId,
                          Pageable pageable);

    @Query("SELECT c.customerType, COUNT(c) FROM Customer c GROUP BY c.customerType")
    List<Object[]> countGroupedByType();

    @Query("SELECT c.city, COUNT(c) FROM Customer c WHERE c.city IS NOT NULL GROUP BY c.city ORDER BY COUNT(c) DESC")
    List<Object[]> countGroupedByCity();
}
