package com.stayease.reservationservice.config;

import com.stayease.reservationservice.client.HotelServiceClient;
import com.stayease.reservationservice.repository.ReservationRepository;
import com.stayease.reservationservice.service.ReservationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Reconciles room occupancy status in Hotel Service for any existing CONFIRMED or
 * CHECKED_IN reservations on startup (for example, records created before room-status
 * synchronization was enabled). Hotel Service preserves MAINTENANCE and INACTIVE rooms.
 */
@Component
public class RoomStatusReconciliationRunner {

    private static final Logger log = LoggerFactory.getLogger(RoomStatusReconciliationRunner.class);

    private final ReservationRepository reservationRepository;
    private final HotelServiceClient hotelServiceClient;

    public RoomStatusReconciliationRunner(
            ReservationRepository reservationRepository,
            HotelServiceClient hotelServiceClient
    ) {
        this.reservationRepository = reservationRepository;
        this.hotelServiceClient = hotelServiceClient;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void reconcileOccupiedRooms() {
        List<Long> occupiedRoomIds;
        try {
            occupiedRoomIds = reservationRepository.findDistinctRoomIdsByStatusIn(
                    ReservationService.ROOM_OCCUPYING_STATUSES
            );
        } catch (Exception ex) {
            log.warn("Skipping room status reconciliation: unable to query active reservations ({})", ex.getMessage());
            return;
        }

        for (Long roomId : occupiedRoomIds) {
            try {
                hotelServiceClient.syncRoomStatus(roomId, "OCCUPIED");
                log.info("Reconciled room {} status to OCCUPIED in Hotel Service", roomId);
            } catch (Exception ex) {
                log.warn("Could not reconcile status for room {}: {}", roomId, ex.getMessage());
            }
        }
    }
}
