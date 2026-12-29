package com.stayease.reservationservice.repository;

import com.stayease.reservationservice.entity.Guest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface GuestRepository extends JpaRepository<Guest, UUID> {

    Optional<Guest> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    Optional<Guest> findByLinkedUserId(UUID linkedUserId);

    @Query("""
            SELECT g FROM Guest g
            WHERE :search IS NULL
               OR LOWER(g.fullName) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(g.email) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(g.phone) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(COALESCE(g.nationality, '')) LIKE LOWER(CONCAT('%', :search, '%'))
            """)
    Page<Guest> searchGuests(@Param("search") String search, Pageable pageable);
}
