package com.estatehub.crm.repository;

import com.estatehub.crm.entity.Employee;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface EmployeeRepository extends JpaRepository<Employee, Long> {

    Optional<Employee> findByEmailIgnoreCase(String email);

    Optional<Employee> findByUserId(Long userId);

    Optional<Employee> findTopByOrderByIdDesc();

    boolean existsByEmailIgnoreCase(String email);

    long countByStatus(String status);

    List<Employee> findAllByStatusOrderByFullNameAsc(String status);

    @Query("""
            SELECT e FROM Employee e
            WHERE (:q IS NULL OR LOWER(e.fullName) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(e.email) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(e.employeeCode) LIKE LOWER(CONCAT('%', :q, '%')))
              AND (:status IS NULL OR e.status = :status)
              AND (:department IS NULL OR e.department = :department)
            """)
    Page<Employee> search(@Param("q") String q,
                          @Param("status") String status,
                          @Param("department") String department,
                          Pageable pageable);

    @Query("SELECT DISTINCT e.department FROM Employee e WHERE e.department IS NOT NULL ORDER BY e.department")
    List<String> findDistinctDepartments();
}
