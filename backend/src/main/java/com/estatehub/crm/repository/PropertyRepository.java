package com.estatehub.crm.repository;

import com.estatehub.crm.entity.Property;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface PropertyRepository extends JpaRepository<Property, Long> {

    Optional<Property> findByPropertyCode(String propertyCode);

    long countByStatus(String status);

    long countByListingType(String listingType);

    List<Property> findTop5ByOrderByCreatedAtDesc();

    List<Property> findAllByOrderByTitleAsc();

    List<Property> findByCreatedAtBetweenOrderByCreatedAtDesc(java.time.LocalDateTime from, java.time.LocalDateTime to);

    boolean existsByPropertyCode(String propertyCode);

    @Query(value = "SELECT COALESCE(MAX(CAST(SUBSTRING_INDEX(property_code, '-', -1) AS UNSIGNED)), 0) FROM properties", nativeQuery = true)
    long findMaxCodeSequence();

    @Query("""
            SELECT p FROM Property p
            WHERE (:q IS NULL OR LOWER(p.title) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(p.propertyCode) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(p.city) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(p.address) LIKE LOWER(CONCAT('%', :q, '%')))
              AND (:type IS NULL OR p.propertyType = :type)
              AND (:listingType IS NULL OR p.listingType = :listingType)
              AND (:status IS NULL OR p.status = :status)
              AND (:city IS NULL OR LOWER(p.city) = LOWER(:city))
              AND (:minPrice IS NULL OR p.price >= :minPrice)
              AND (:maxPrice IS NULL OR p.price <= :maxPrice)
              AND (:bedrooms IS NULL OR p.bedrooms >= :bedrooms)
            """)
    Page<Property> search(@Param("q") String q,
                          @Param("type") String type,
                          @Param("listingType") String listingType,
                          @Param("status") String status,
                          @Param("city") String city,
                          @Param("minPrice") BigDecimal minPrice,
                          @Param("maxPrice") BigDecimal maxPrice,
                          @Param("bedrooms") Integer bedrooms,
                          Pageable pageable);

    @Query("SELECT p.status, COUNT(p) FROM Property p GROUP BY p.status")
    List<Object[]> countGroupedByStatus();

    @Query("SELECT p.city, COUNT(p) FROM Property p GROUP BY p.city ORDER BY COUNT(p) DESC")
    List<Object[]> countGroupedByCity();

    @Query("SELECT COALESCE(SUM(p.price), 0) FROM Property p WHERE p.status = :status")
    BigDecimal sumPriceByStatus(@Param("status") String status);

    @Query("SELECT DISTINCT p.city FROM Property p ORDER BY p.city")
    List<String> findDistinctCities();
}
