package com.stayease.reservationservice.service;

import com.stayease.reservationservice.client.HotelServiceClient;
import com.stayease.reservationservice.dto.request.CreateReservationRequest;
import com.stayease.reservationservice.dto.request.UpdateReservationRequest;
import com.stayease.reservationservice.dto.response.ReservationResponse;
import com.stayease.reservationservice.dto.response.RoomResponse;
import com.stayease.reservationservice.dto.response.RoomTypeResponse;
import com.stayease.reservationservice.entity.Guest;
import com.stayease.reservationservice.entity.Reservation;
import com.stayease.reservationservice.enums.ReservationStatus;
import com.stayease.reservationservice.exception.ResourceNotFoundException;
import com.stayease.reservationservice.repository.ReservationRepository;
import com.stayease.reservationservice.security.AuthenticatedUser;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class ReservationService {

    public static final List<ReservationStatus> BLOCKING_STATUSES =
            List.of(
                    ReservationStatus.PENDING,
                    ReservationStatus.CONFIRMED,
                    ReservationStatus.CHECKED_IN
            );

    public static final List<ReservationStatus> ROOM_OCCUPYING_STATUSES =
            List.of(
                    ReservationStatus.CONFIRMED,
                    ReservationStatus.CHECKED_IN
            );

    private final ReservationRepository reservationRepository;
    private final GuestService guestService;
    private final HotelServiceClient hotelServiceClient;

    public ReservationService(
            ReservationRepository reservationRepository,
            GuestService guestService,
            HotelServiceClient hotelServiceClient
    ) {
        this.reservationRepository = reservationRepository;
        this.guestService = guestService;
        this.hotelServiceClient = hotelServiceClient;
    }

    public ReservationResponse createReservation(
            CreateReservationRequest request,
            AuthenticatedUser actor
    ) {
        if (!request.checkOutDate().isAfter(request.checkInDate())) {
            throw new IllegalArgumentException("Check-out date must be after check-in date.");
        }

        // Resolve guest securely: CUSTOMER can never impersonate another guest.
        Guest guest;
        UUID customerId = null;
        if (actor.isCustomer()) {
            guest = guestService.resolveOrCreateCustomerGuest(actor);
            customerId = actor.userId();
        } else {
            if (request.guestId() == null) {
                throw new IllegalArgumentException("Guest ID is required when creating a reservation as staff.");
            }
            guest = guestService.findGuestOrThrow(request.guestId());
            customerId = guest.getLinkedUserId();
        }

        RoomResponse room = hotelServiceClient.getRoomById(request.roomId());
        if (room == null) {
            throw new ResourceNotFoundException("Room not found with ID: " + request.roomId());
        }
        if (!"AVAILABLE".equalsIgnoreCase(room.status())) {
            throw new IllegalStateException("The selected room is not available for reservations.");
        }

        RoomTypeResponse roomType = hotelServiceClient.getRoomTypeById(room.roomTypeId());
        if (roomType == null) {
            throw new ResourceNotFoundException("Room type not found for room ID: " + request.roomId());
        }
        if (request.numberOfGuests() > roomType.maxOccupancy()) {
            throw new IllegalArgumentException(
                    "Number of guests exceeds the room's maximum occupancy of " + roomType.maxOccupancy() + "."
            );
        }

        long overlaps = reservationRepository.countOverlappingReservations(
                request.roomId(),
                request.checkInDate(),
                request.checkOutDate(),
                BLOCKING_STATUSES,
                null
        );
        if (overlaps > 0) {
            throw new IllegalStateException("The selected room is already reserved for these dates.");
        }

        long nights = ChronoUnit.DAYS.between(request.checkInDate(), request.checkOutDate());
        BigDecimal pricePerNight = roomType.basePrice();
        BigDecimal totalPrice = pricePerNight.multiply(BigDecimal.valueOf(nights));

        Reservation reservation = new Reservation();
        reservation.setReservationReference(generateReservationReference());
        reservation.setCustomerId(customerId);
        reservation.setGuest(guest);
        reservation.setRoomId(request.roomId());
        reservation.setRoomNumber(room.roomNumber());
        reservation.setRoomName(room.name() != null && !room.name().isBlank() ? room.name() : "Room " + room.roomNumber());
        reservation.setRoomCategory(room.category() != null ? room.category() : "SINGLE");
        reservation.setCurrency(room.currency() != null && !room.currency().isBlank() ? room.currency() : "USD");
        reservation.setCheckInDate(request.checkInDate());
        reservation.setCheckOutDate(request.checkOutDate());
        reservation.setNumberOfGuests(request.numberOfGuests());
        reservation.setPricePerNight(pricePerNight);
        reservation.setTotalPrice(totalPrice);
        reservation.setStatus(ReservationStatus.PENDING);
        reservation.setSpecialRequests(blankToNull(request.specialRequests()));

        return ReservationMapper.toResponse(reservationRepository.save(reservation));
    }

    public ReservationResponse updateReservation(
            Long id,
            UpdateReservationRequest request
    ) {
        Reservation reservation = findReservationOrThrow(id);

        if (reservation.getStatus() != ReservationStatus.PENDING
                && reservation.getStatus() != ReservationStatus.CONFIRMED) {
            throw new IllegalStateException(
                    "Only pending or confirmed reservations can be edited."
            );
        }
        if (!request.checkOutDate().isAfter(request.checkInDate())) {
            throw new IllegalArgumentException("Check-out date must be after check-in date.");
        }

        RoomResponse room = hotelServiceClient.getRoomById(request.roomId());
        if (room == null) {
            throw new ResourceNotFoundException("Room not found with ID: " + request.roomId());
        }
        if (!"AVAILABLE".equalsIgnoreCase(room.status())
                && !request.roomId().equals(reservation.getRoomId())) {
            throw new IllegalStateException("The selected room is not available for reservations.");
        }

        RoomTypeResponse roomType = hotelServiceClient.getRoomTypeById(room.roomTypeId());
        if (request.numberOfGuests() > roomType.maxOccupancy()) {
            throw new IllegalArgumentException(
                    "Number of guests exceeds the room's maximum occupancy of " + roomType.maxOccupancy() + "."
            );
        }

        long overlaps = reservationRepository.countOverlappingReservations(
                request.roomId(),
                request.checkInDate(),
                request.checkOutDate(),
                BLOCKING_STATUSES,
                id
        );
        if (overlaps > 0) {
            throw new IllegalStateException("The selected room is already reserved for these dates.");
        }

        long nights = ChronoUnit.DAYS.between(request.checkInDate(), request.checkOutDate());
        BigDecimal pricePerNight = roomType.basePrice();

        reservation.setRoomId(request.roomId());
        reservation.setRoomNumber(room.roomNumber());
        reservation.setRoomName(room.name() != null ? room.name() : "Room " + room.roomNumber());
        reservation.setRoomCategory(room.category() != null ? room.category() : "SINGLE");
        reservation.setCurrency(room.currency() != null ? room.currency() : "USD");
        reservation.setCheckInDate(request.checkInDate());
        reservation.setCheckOutDate(request.checkOutDate());
        reservation.setNumberOfGuests(request.numberOfGuests());
        reservation.setPricePerNight(pricePerNight);
        reservation.setTotalPrice(pricePerNight.multiply(BigDecimal.valueOf(nights)));
        reservation.setSpecialRequests(blankToNull(request.specialRequests()));

        return ReservationMapper.toResponse(reservationRepository.save(reservation));
    }

    @Transactional(readOnly = true)
    public ReservationResponse getReservationById(Long id, AuthenticatedUser actor) {
        Reservation reservation = findReservationOrThrow(id);
        enforceReadAccess(reservation, actor);
        return ReservationMapper.toResponse(reservation);
    }

    @Transactional(readOnly = true)
    public ReservationResponse getReservationByReference(String reference, AuthenticatedUser actor) {
        Reservation reservation = reservationRepository.findByReservationReference(reference)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Reservation not found with reference: " + reference
                ));
        enforceReadAccess(reservation, actor);
        return ReservationMapper.toResponse(reservation);
    }

    @Transactional(readOnly = true)
    public Page<ReservationResponse> filterReservations(
            String search,
            ReservationStatus status,
            LocalDate checkInFrom,
            LocalDate checkInTo,
            UUID guestId,
            Long roomId,
            Pageable pageable
    ) {
        Specification<Reservation> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (checkInFrom != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("checkInDate"), checkInFrom));
            }
            if (checkInTo != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("checkInDate"), checkInTo));
            }
            if (guestId != null) {
                predicates.add(cb.equal(root.get("guest").get("id"), guestId));
            }
            if (roomId != null) {
                predicates.add(cb.equal(root.get("roomId"), roomId));
            }
            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("reservationReference")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("roomNumber"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("roomName"), "")), pattern),
                        cb.like(cb.lower(root.get("guest").get("fullName")), pattern),
                        cb.like(cb.lower(root.get("guest").get("email")), pattern)
                ));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return reservationRepository.findAll(spec, pageable)
                .map(ReservationMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<ReservationResponse> getCustomerReservations(
            UUID customerId,
            ReservationStatus status,
            Pageable pageable
    ) {
        if (status != null) {
            return reservationRepository.findByCustomerIdAndStatus(customerId, status, pageable)
                    .map(ReservationMapper::toResponse);
        }
        return reservationRepository.findByCustomerId(customerId, pageable)
                .map(ReservationMapper::toResponse);
    }

    @Transactional(readOnly = true)
    public List<Long> getUnavailableRoomIds(LocalDate checkInDate, LocalDate checkOutDate) {
        if (!checkOutDate.isAfter(checkInDate)) {
            throw new IllegalArgumentException("Check-out date must be after check-in date.");
        }
        return reservationRepository.findUnavailableRoomIds(
                checkInDate,
                checkOutDate,
                BLOCKING_STATUSES
        );
    }

    public ReservationResponse updateStatus(
            Long id,
            ReservationStatus targetStatus,
            String reason,
            AuthenticatedUser actor
    ) {
        return switch (targetStatus) {
            case CONFIRMED -> confirmReservation(id, actor);
            case CHECKED_IN -> checkInReservation(id, actor);
            case CHECKED_OUT -> checkOutReservation(id, actor);
            case CANCELLED -> cancelReservation(id, reason, actor);
            case PENDING -> throw new IllegalStateException(
                    "Cannot transition a reservation back to PENDING."
            );
        };
    }

    public ReservationResponse confirmReservation(Long id, AuthenticatedUser actor) {
        if (!actor.isStaff()) {
            throw new AccessDeniedException("Only staff members can confirm reservations.");
        }
        Reservation reservation = findReservationOrThrow(id);
        if (reservation.getStatus() != ReservationStatus.PENDING) {
            throw new IllegalStateException("Only pending reservations can be confirmed.");
        }

        long overlaps = reservationRepository.countOverlappingReservations(
                reservation.getRoomId(),
                reservation.getCheckInDate(),
                reservation.getCheckOutDate(),
                List.of(ReservationStatus.CONFIRMED, ReservationStatus.CHECKED_IN),
                id
        );
        if (overlaps > 0) {
            throw new IllegalStateException(
                    "Cannot confirm because another confirmed reservation overlaps these dates."
            );
        }

        reservation.setStatus(ReservationStatus.CONFIRMED);
        Reservation saved = reservationRepository.save(reservation);
        hotelServiceClient.syncRoomStatus(saved.getRoomId(), "OCCUPIED");
        return ReservationMapper.toResponse(saved);
    }

    public ReservationResponse cancelReservation(Long id, String reason, AuthenticatedUser actor) {
        Reservation reservation = findReservationOrThrow(id);
        if (actor.isCustomer()) {
            if (!actor.userId().equals(reservation.getCustomerId())) {
                throw new AccessDeniedException("You can only cancel your own reservations.");
            }
        }
        if (reservation.getStatus() != ReservationStatus.PENDING
                && reservation.getStatus() != ReservationStatus.CONFIRMED) {
            throw new IllegalStateException("Only pending or confirmed reservations can be cancelled.");
        }

        reservation.setStatus(ReservationStatus.CANCELLED);
        reservation.setCancellationReason(blankToNull(reason));
        Reservation saved = reservationRepository.save(reservation);
        syncRoomAvailableIfNoActiveOccupancy(saved.getRoomId());
        return ReservationMapper.toResponse(saved);
    }

    public ReservationResponse checkInReservation(Long id, AuthenticatedUser actor) {
        if (!actor.isStaff()) {
            throw new AccessDeniedException("Only staff members can check guests in.");
        }
        Reservation reservation = findReservationOrThrow(id);
        if (reservation.getStatus() != ReservationStatus.CONFIRMED) {
            throw new IllegalStateException("Only confirmed reservations can be checked in.");
        }
        reservation.setStatus(ReservationStatus.CHECKED_IN);
        Reservation saved = reservationRepository.save(reservation);
        hotelServiceClient.syncRoomStatus(saved.getRoomId(), "OCCUPIED");
        return ReservationMapper.toResponse(saved);
    }

    public ReservationResponse checkOutReservation(Long id, AuthenticatedUser actor) {
        if (!actor.isStaff()) {
            throw new AccessDeniedException("Only staff members can check guests out.");
        }
        Reservation reservation = findReservationOrThrow(id);
        if (reservation.getStatus() != ReservationStatus.CHECKED_IN) {
            throw new IllegalStateException("Only checked-in reservations can be checked out.");
        }
        reservation.setStatus(ReservationStatus.CHECKED_OUT);
        Reservation saved = reservationRepository.save(reservation);
        syncRoomAvailableIfNoActiveOccupancy(saved.getRoomId());
        return ReservationMapper.toResponse(saved);
    }

    @Transactional(readOnly = true)
    public boolean hasActiveStayForRoom(Long roomId) {
        return reservationRepository.existsByRoomIdAndStatus(roomId, ReservationStatus.CHECKED_IN);
    }

    private void syncRoomAvailableIfNoActiveOccupancy(Long roomId) {
        if (!reservationRepository.existsByRoomIdAndStatusIn(roomId, ROOM_OCCUPYING_STATUSES)) {
            hotelServiceClient.syncRoomStatus(roomId, "AVAILABLE");
        }
    }

    private void enforceReadAccess(Reservation reservation, AuthenticatedUser actor) {
        if (actor.isStaff()) return;
        if (!actor.userId().equals(reservation.getCustomerId())) {
            throw new AccessDeniedException("You do not have permission to view this reservation.");
        }
    }

    private Reservation findReservationOrThrow(Long id) {
        return reservationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Reservation not found with ID: " + id));
    }

    private String generateReservationReference() {
        return "STAY-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    }

    private String blankToNull(String value) {
        if (value == null || value.isBlank()) return null;
        return value.trim();
    }
}
