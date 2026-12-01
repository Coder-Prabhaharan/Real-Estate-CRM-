package com.estatehub.crm.repository;

import com.estatehub.crm.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    Optional<User> findByResetToken(String resetToken);

    long countByStatus(String status);

    List<User> findAllByRoleNameOrderByFullNameAsc(String roleName);

    @Query("""
            SELECT u FROM User u
            WHERE (:q IS NULL OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :q, '%'))
                   OR LOWER(u.email) LIKE LOWER(CONCAT('%', :q, '%')))
              AND (:roleId IS NULL OR u.role.id = :roleId)
              AND (:status IS NULL OR u.status = :status)
            """)
    Page<User> search(@Param("q") String q,
                      @Param("roleId") Long roleId,
                      @Param("status") String status,
                      Pageable pageable);
}
