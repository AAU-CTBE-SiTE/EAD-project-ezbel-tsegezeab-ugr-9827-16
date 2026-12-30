package com.stayease.reservationservice.repository;

import com.stayease.reservationservice.entity.Reservation;
import com.stayease.reservationservice.enums.ReservationStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ReservationRepository
        extends JpaRepository<Reservation, Long>, JpaSpecificationExecutor<Reservation> {

    Optional<Reservation> findByReservationReference(String reservationReference);

    Page<Reservation> findByCustomerId(UUID customerId, Pageable pageable);

    Page<Reservation> findByCustomerIdAndStatus(
            UUID customerId,
            ReservationStatus status,
            Pageable pageable
    );

    Page<Reservation> findByGuestId(UUID guestId, Pageable pageable);

    long countByGuestId(UUID guestId);

    @Query("SELECT MAX(r.checkOutDate) FROM Reservation r WHERE r.guest.id = :guestId")
    LocalDate findLastStayDateByGuestId(@Param("guestId") UUID guestId);

    long countByStatus(ReservationStatus status);

    long countByCheckInDateAndStatusIn(LocalDate date, Collection<ReservationStatus> statuses);

    long countByCheckOutDateAndStatusIn(LocalDate date, Collection<ReservationStatus> statuses);

    @Query("""
            SELECT COALESCE(SUM(r.totalPrice), 0)
            FROM Reservation r
            WHERE r.status <> com.stayease.reservationservice.enums.ReservationStatus.CANCELLED
              AND r.checkInDate BETWEEN :from AND :to
            """)
    BigDecimal sumRevenueBetween(@Param("from") LocalDate from, @Param("to") LocalDate to);

    @Query("""
            SELECT r FROM Reservation r
            WHERE r.checkInDate BETWEEN :from AND :to
            ORDER BY r.checkInDate ASC
            """)
    List<Reservation> findAllInDateRange(@Param("from") LocalDate from, @Param("to") LocalDate to);

    @Query("""
            SELECT COUNT(r)
            FROM Reservation r
            WHERE r.roomId = :roomId
              AND r.status IN :blockingStatuses
              AND r.checkInDate < :checkOutDate
              AND r.checkOutDate > :checkInDate
              AND (:excludeReservationId IS NULL OR r.id <> :excludeReservationId)
            """)
    long countOverlappingReservations(
            @Param("roomId") Long roomId,
            @Param("checkInDate") LocalDate checkInDate,
            @Param("checkOutDate") LocalDate checkOutDate,
            @Param("blockingStatuses") Iterable<ReservationStatus> blockingStatuses,
            @Param("excludeReservationId") Long excludeReservationId
    );

    @Query("""
            SELECT DISTINCT r.roomId
            FROM Reservation r
            WHERE r.status IN :blockingStatuses
              AND r.checkInDate < :checkOutDate
              AND r.checkOutDate > :checkInDate
            """)
    List<Long> findUnavailableRoomIds(
            @Param("checkInDate") LocalDate checkInDate,
            @Param("checkOutDate") LocalDate checkOutDate,
            @Param("blockingStatuses") Iterable<ReservationStatus> blockingStatuses
    );

    List<Reservation> findByCheckInDateAndStatusIn(LocalDate date, Collection<ReservationStatus> statuses);

    boolean existsByRoomIdAndStatusIn(Long roomId, Collection<ReservationStatus> statuses);

    boolean existsByRoomIdAndStatus(Long roomId, ReservationStatus status);

    @Query("""
            SELECT DISTINCT r.roomId
            FROM Reservation r
            WHERE r.status IN :statuses
            """)
    List<Long> findDistinctRoomIdsByStatusIn(
            @Param("statuses") Collection<ReservationStatus> statuses
    );
}
