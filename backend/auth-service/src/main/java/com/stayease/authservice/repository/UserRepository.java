package com.stayease.authservice.repository;

import com.stayease.authservice.entity.User;
import com.stayease.authservice.entity.UserRole;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    @Query("""
            SELECT u FROM User u
            WHERE u.role IN :staffRoles
              AND (:role IS NULL OR u.role = :role)
              AND (:active IS NULL OR u.active = :active)
              AND (:search IS NULL
                   OR LOWER(u.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(u.email) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(u.department, '')) LIKE LOWER(CONCAT('%', :search, '%'))
                   OR LOWER(COALESCE(u.jobTitle, '')) LIKE LOWER(CONCAT('%', :search, '%')))
            """)
    Page<User> findStaff(
            @Param("staffRoles") Collection<UserRole> staffRoles,
            @Param("role") UserRole role,
            @Param("active") Boolean active,
            @Param("search") String search,
            Pageable pageable
    );
}
