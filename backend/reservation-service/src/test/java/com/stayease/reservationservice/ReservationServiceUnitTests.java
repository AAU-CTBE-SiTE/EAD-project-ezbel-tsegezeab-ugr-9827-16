package com.stayease.reservationservice;

import com.stayease.reservationservice.client.HotelServiceClient;
import com.stayease.reservationservice.dto.request.CreateReservationRequest;
import com.stayease.reservationservice.dto.response.ReservationResponse;
import com.stayease.reservationservice.dto.response.RoomResponse;
import com.stayease.reservationservice.dto.response.RoomTypeResponse;
import com.stayease.reservationservice.entity.Guest;
import com.stayease.reservationservice.entity.Reservation;
import com.stayease.reservationservice.enums.ReservationStatus;
import com.stayease.reservationservice.repository.GuestRepository;
import com.stayease.reservationservice.repository.ReservationRepository;
import com.stayease.reservationservice.security.AuthenticatedUser;
import com.stayease.reservationservice.service.GuestService;
import com.stayease.reservationservice.service.ReportService;
import com.stayease.reservationservice.service.ReservationService;
import com.stayease.reservationservice.service.StayEaseAiTools;
import com.stayease.reservationservice.util.PhoneNumberUtils;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.access.AccessDeniedException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class ReservationServiceUnitTests {

    private ReservationRepository reservationRepository;
    private GuestService guestService;
    private HotelServiceClient hotelServiceClient;
    private ReservationService reservationService;

    private final AuthenticatedUser staffActor =
            new AuthenticatedUser(UUID.randomUUID(), "desk@example.com", "Front Desk", "RECEPTIONIST");
    private final AuthenticatedUser customerActor =
            new AuthenticatedUser(UUID.randomUUID(), "guest@example.com", "Guest User", "CUSTOMER");

    @BeforeEach
    void setUp() {
        reservationRepository = mock(ReservationRepository.class);
        guestService = mock(GuestService.class);
        hotelServiceClient = mock(HotelServiceClient.class);
        reservationService = new ReservationService(reservationRepository, guestService, hotelServiceClient);
    }

    @Test
    void createReservationCalculatesTotalAndIgnoresCustomerSuppliedGuestId() {
        UUID spoofedGuestId = UUID.randomUUID();
        Guest resolvedGuest = new Guest();
        resolvedGuest.setId(UUID.randomUUID());
        resolvedGuest.setFullName("Guest User");
        resolvedGuest.setEmail("guest@example.com");
        resolvedGuest.setLinkedUserId(customerActor.userId());

        when(guestService.resolveOrCreateCustomerGuest(customerActor)).thenReturn(resolvedGuest);
        when(hotelServiceClient.getRoomById(10L)).thenReturn(new RoomResponse(
                10L, "101", "Room 101", "DELUXE", 1, 2, 32,
                new BigDecimal("200.00"), "USD", "Deluxe room", "AVAILABLE",
                1L, "Deluxe", List.of("Wi-Fi"), List.of()
        ));
        when(hotelServiceClient.getRoomTypeById(1L)).thenReturn(
                new RoomTypeResponse(1L, "Deluxe", "Spacious", 2, new BigDecimal("200.00"))
        );
        when(reservationRepository.countOverlappingReservations(eq(10L), any(), any(), any(), isNull()))
                .thenReturn(0L);
        when(reservationRepository.save(any(Reservation.class))).thenAnswer(inv -> {
            Reservation r = inv.getArgument(0);
            r.setId(42L);
            return r;
        });

        LocalDate checkIn = LocalDate.now().plusDays(1);
        LocalDate checkOut = checkIn.plusDays(3);
        ReservationResponse response = reservationService.createReservation(
                new CreateReservationRequest(spoofedGuestId, 10L, checkIn, checkOut, 2, "Quiet floor"),
                customerActor
        );

        assertEquals(resolvedGuest.getId(), response.guestId());
        assertNotEquals(spoofedGuestId, response.guestId());
        assertEquals(customerActor.userId(), response.customerId());
        assertEquals(3L, response.nights());
        assertEquals(new BigDecimal("600.00"), response.totalAmount());
        assertEquals(ReservationStatus.PENDING, response.status());
        verify(guestService, never()).findGuestOrThrow(spoofedGuestId);
    }

    @Test
    void createReservationRejectsOverlappingDates() {
        Guest g = new Guest();
        g.setId(UUID.randomUUID());
        when(guestService.findGuestOrThrow(g.getId())).thenReturn(g);
        when(hotelServiceClient.getRoomById(10L)).thenReturn(new RoomResponse(
                10L, "101", "Room 101", "DELUXE", 1, 2, 32,
                new BigDecimal("200.00"), "USD", "Deluxe", "AVAILABLE",
                1L, "Deluxe", List.of(), List.of()
        ));
        when(hotelServiceClient.getRoomTypeById(1L)).thenReturn(
                new RoomTypeResponse(1L, "Deluxe", "Spacious", 2, new BigDecimal("200.00"))
        );
        when(reservationRepository.countOverlappingReservations(eq(10L), any(), any(), any(), isNull()))
                .thenReturn(1L);

        LocalDate checkIn = LocalDate.now().plusDays(2);
        assertThrows(IllegalStateException.class, () -> reservationService.createReservation(
                new CreateReservationRequest(g.getId(), 10L, checkIn, checkIn.plusDays(2), 1, null),
                staffActor
        ));
    }

    @Test
    void createReservationRejectsExceedingOccupancy() {
        Guest g = new Guest();
        g.setId(UUID.randomUUID());
        when(guestService.findGuestOrThrow(g.getId())).thenReturn(g);
        when(hotelServiceClient.getRoomById(10L)).thenReturn(new RoomResponse(
                10L, "101", "Room 101", "SINGLE", 1, 1, 20,
                new BigDecimal("100.00"), "USD", "Single", "AVAILABLE",
                1L, "Single", List.of(), List.of()
        ));
        when(hotelServiceClient.getRoomTypeById(1L)).thenReturn(
                new RoomTypeResponse(1L, "Single", "Cozy", 1, new BigDecimal("100.00"))
        );

        LocalDate checkIn = LocalDate.now().plusDays(2);
        assertThrows(IllegalArgumentException.class, () -> reservationService.createReservation(
                new CreateReservationRequest(g.getId(), 10L, checkIn, checkIn.plusDays(1), 3, null),
                staffActor
        ));
    }

    @Test
    void invalidLifecycleTransitionsAreBlocked() {
        Reservation checkedIn = new Reservation();
        checkedIn.setId(7L);
        checkedIn.setStatus(ReservationStatus.CHECKED_IN);
        when(reservationRepository.findById(7L)).thenReturn(Optional.of(checkedIn));

        assertThrows(IllegalStateException.class, () -> reservationService.confirmReservation(7L, staffActor));
        assertThrows(IllegalStateException.class, () -> reservationService.cancelReservation(7L, "No", staffActor));

        Reservation pending = new Reservation();
        pending.setId(8L);
        pending.setStatus(ReservationStatus.PENDING);
        when(reservationRepository.findById(8L)).thenReturn(Optional.of(pending));

        assertThrows(IllegalStateException.class, () -> reservationService.checkInReservation(8L, staffActor));
        assertThrows(IllegalStateException.class, () -> reservationService.checkOutReservation(8L, staffActor));
    }

    @Test
    void customerCannotCancelAnotherCustomersReservation() {
        Reservation other = new Reservation();
        other.setId(9L);
        other.setCustomerId(UUID.randomUUID());
        other.setStatus(ReservationStatus.PENDING);
        when(reservationRepository.findById(9L)).thenReturn(Optional.of(other));

        assertThrows(
                AccessDeniedException.class,
                () -> reservationService.cancelReservation(9L, "Oops", customerActor)
        );
    }

    @Test
    void reservationPhoneNormalizationSupportsEthiopianAndInternationalFormats() {
        assertEquals("+251911223344", PhoneNumberUtils.normalizeRequired("0911223344"));
        assertEquals("+442079460958", PhoneNumberUtils.normalizeRequired("+44 20 7946 0958"));
        assertThrows(IllegalArgumentException.class, () -> PhoneNumberUtils.normalizeRequired("000"));
    }

    @Test
    void lifecycleTransitionsSyncRoomStatusWithHotelService() {
        Guest guest = new Guest();
        guest.setId(UUID.randomUUID());
        guest.setFullName("Test Guest");
        guest.setEmail("guest@example.com");

        Reservation reservation = new Reservation();
        reservation.setId(20L);
        reservation.setReservationReference("STAY-SYNC01");
        reservation.setGuest(guest);
        reservation.setRoomId(15L);
        reservation.setRoomNumber("205");
        reservation.setRoomName("Deluxe Room");
        reservation.setRoomCategory("DELUXE");
        reservation.setCurrency("USD");
        reservation.setCheckInDate(LocalDate.now().plusDays(1));
        reservation.setCheckOutDate(LocalDate.now().plusDays(3));
        reservation.setNumberOfGuests(2);
        reservation.setPricePerNight(new BigDecimal("150.00"));
        reservation.setTotalPrice(new BigDecimal("300.00"));
        reservation.setStatus(ReservationStatus.PENDING);

        when(reservationRepository.findById(20L)).thenReturn(Optional.of(reservation));
        when(reservationRepository.save(any(Reservation.class))).thenAnswer(inv -> inv.getArgument(0));
        when(reservationRepository.countOverlappingReservations(any(), any(), any(), any(), any())).thenReturn(0L);
        when(reservationRepository.existsByRoomIdAndStatusIn(eq(15L), any())).thenReturn(false);

        reservationService.confirmReservation(20L, staffActor);
        verify(hotelServiceClient).syncRoomStatus(15L, "OCCUPIED");

        reservationService.checkInReservation(20L, staffActor);
        verify(hotelServiceClient, times(2)).syncRoomStatus(15L, "OCCUPIED");

        reservationService.checkOutReservation(20L, staffActor);
        verify(hotelServiceClient).syncRoomStatus(15L, "AVAILABLE");

        reservation.setStatus(ReservationStatus.CONFIRMED);
        reservationService.cancelReservation(20L, "Changed plans", staffActor);
        verify(hotelServiceClient, times(2)).syncRoomStatus(15L, "AVAILABLE");
    }

    @Test
    void aiToolsEnforceRoleScopingAndRecordProvenance() {
        ReportService reportService = mock(ReportService.class);
        GuestRepository guestRepository = mock(GuestRepository.class);
        StayEaseAiTools customerTools = new StayEaseAiTools(
                customerActor,
                hotelServiceClient,
                reservationRepository,
                guestRepository,
                reportService
        );

        assertTrue(customerTools.getHotelMetrics().containsKey("error"));
        assertTrue(customerTools.getTodaysCheckIns().containsKey("error"));
        assertTrue(customerTools.searchGuestReservations("Alice").containsKey("error"));
        assertEquals(
                List.of("getHotelMetrics", "getTodaysCheckIns", "searchGuestReservations"),
                customerTools.getToolsCalled()
        );
        verifyNoInteractions(reportService);
    }
}
