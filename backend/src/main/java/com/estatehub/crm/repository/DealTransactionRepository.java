package com.estatehub.crm.repository;

import com.estatehub.crm.entity.DealTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public interface DealTransactionRepository extends JpaRepository<DealTransaction, Long> {

    List<DealTransaction> findByDealIdOrderByTransactionDateDescIdDesc(Long dealId);

    @Query("SELECT COALESCE(SUM(t.amount), 0) FROM DealTransaction t WHERE t.transactionDate BETWEEN :from AND :to")
    BigDecimal sumBetween(@Param("from") LocalDate from, @Param("to") LocalDate to);

    @Query("SELECT COALESCE(SUM(t.amount), 0) FROM DealTransaction t WHERE t.deal.id = :dealId")
    BigDecimal sumByDeal(@Param("dealId") Long dealId);

    @Query("SELECT COALESCE(SUM(t.amount), 0) FROM DealTransaction t WHERE t.deal.id = :dealId AND t.transactionType <> 'REFUND'")
    BigDecimal sumCollectedByDeal(@Param("dealId") Long dealId);

    @Query(value = """
            SELECT DATE_FORMAT(transaction_date, '%Y-%m') AS ym, SUM(CASE WHEN transaction_type = 'REFUND' THEN -amount ELSE amount END) AS collected
            FROM deal_transactions
            WHERE transaction_date >= :from
            GROUP BY ym
            ORDER BY ym
            """, nativeQuery = true)
    List<Object[]> monthlyCollectionsSince(@Param("from") LocalDate from);

    void deleteByDealId(Long dealId);
}
