package com.stayease.reservationservice.service;

import com.stayease.reservationservice.dto.request.GuestRequest;
import com.stayease.reservationservice.dto.response.GuestResponse;
import com.stayease.reservationservice.dto.response.ReservationResponse;
import com.stayease.reservationservice.entity.Guest;
import com.stayease.reservationservice.exception.DuplicateResourceException;
import com.stayease.reservationservice.exception.ResourceNotFoundException;
import com.stayease.reservationservice.repository.GuestRepository;
import com.stayease.reservationservice.repository.ReservationRepository;
import com.stayease.reservationservice.security.AuthenticatedUser;
import com.stayease.reservationservice.util.PhoneNumberUtils;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Locale;
import java.util.UUID;

@Service
@Transactional
public class GuestService {

    private final GuestRepository guestRepository;
    private final ReservationRepository reservationRepository;

    public GuestService(
            GuestRepository guestRepository,
            ReservationRepository reservationRepository
    ) {
        this.guestRepository = guestRepository;
        this.reservationRepository = reservationRepository;
    }

    @Transactional(readOnly = true)
    public Page<GuestResponse> listGuests(String search, Pageable pageable) {
        String normalizedSearch =
                (search == null || search.isBlank()) ? null : search.trim().toLowerCase(Locale.ROOT);

        Specification<Guest> spec = (root, query, cb) -> {
            if (normalizedSearch == null) {
                return cb.conjunction();
            }
            String pattern = "%" + normalizedSearch + "%";
            return cb.or(
                    cb.like(cb.lower(root.get("fullName")), pattern),
                    cb.like(cb.lower(root.get("email")), pattern),
                    cb.like(cb.lower(root.get("phone")), pattern),
                    cb.like(cb.lower(cb.coalesce(root.get("nationality"), "")), pattern)
            );
        };

        return guestRepository.findAll(spec, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public GuestResponse getGuestById(UUID id) {
        Guest guest = findGuestOrThrow(id);
        return toResponse(guest);
    }

    @Transactional(readOnly = true)
    public Page<ReservationResponse> getGuestReservations(UUID id, Pageable pageable) {
        findGuestOrThrow(id);
        return reservationRepository.findByGuestId(id, pageable)
                .map(ReservationMapper::toResponse);
    }

    public GuestResponse createGuest(GuestRequest request) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (guestRepository.existsByEmailIgnoreCase(email)) {
            throw new DuplicateResourceException("A guest with this email already exists.");
        }

        Guest guest = new Guest();
        guest.setFullName(request.fullName().trim());
        guest.setEmail(email);
        guest.setPhone(PhoneNumberUtils.normalizeRequired(request.phone()));
        guest.setAddress(blankToNull(request.address()));
        guest.setIdDocumentNumber(blankToNull(request.idDocumentNumber()));
        guest.setNationality(blankToNull(request.nationality()));
        guest.setNotes(blankToNull(request.notes()));

        return toResponse(guestRepository.save(guest));
    }

    public GuestResponse updateGuest(UUID id, GuestRequest request) {
        Guest guest = findGuestOrThrow(id);
        String email = request.email().trim().toLowerCase(Locale.ROOT);

        guestRepository.findByEmailIgnoreCase(email)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new DuplicateResourceException("A guest with this email already exists.");
                });

        guest.setFullName(request.fullName().trim());
        guest.setEmail(email);
        guest.setPhone(PhoneNumberUtils.normalizeRequired(request.phone()));
        guest.setAddress(blankToNull(request.address()));
        guest.setIdDocumentNumber(blankToNull(request.idDocumentNumber()));
        guest.setNationality(blankToNull(request.nationality()));
        guest.setNotes(blankToNull(request.notes()));

        return toResponse(guestRepository.save(guest));
    }

    /**
     * Resolves (or auto-provisions) the Guest profile linked to an authenticated CUSTOMER JWT.
     */
    public Guest resolveOrCreateCustomerGuest(AuthenticatedUser user) {
        return guestRepository.findByLinkedUserId(user.userId())
                .orElseGet(() -> {
                    String email = user.email().trim().toLowerCase(Locale.ROOT);
                    return guestRepository.findByEmailIgnoreCase(email)
                            .map(existing -> {
                                if (existing.getLinkedUserId() == null) {
                                    existing.setLinkedUserId(user.userId());
                                    return guestRepository.save(existing);
                                }
                                return existing;
                            })
                            .orElseGet(() -> {
                                Guest guest = new Guest();
                                guest.setFullName(user.fullName());
                                guest.setEmail(email);
                                guest.setPhone("Not provided");
                                guest.setLinkedUserId(user.userId());
                                return guestRepository.save(guest);
                            });
                });
    }

    @Transactional(readOnly = true)
    public Guest findGuestOrThrow(UUID id) {
        return guestRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Guest not found with ID: " + id));
    }

    private String blankToNull(String value) {
        if (value == null || value.isBlank()) return null;
        return value.trim();
    }

    private GuestResponse toResponse(Guest guest) {
        long totalStays = reservationRepository.countByGuestId(guest.getId());
        LocalDate lastStay = reservationRepository.findLastStayDateByGuestId(guest.getId());
        return new GuestResponse(
                guest.getId(),
                guest.getFullName(),
                guest.getEmail(),
                guest.getPhone(),
                guest.getAddress(),
                guest.getIdDocumentNumber(),
                guest.getNationality(),
                guest.getNotes(),
                totalStays,
                lastStay,
                guest.getCreatedAt(),
                guest.getUpdatedAt()
        );
    }
}
