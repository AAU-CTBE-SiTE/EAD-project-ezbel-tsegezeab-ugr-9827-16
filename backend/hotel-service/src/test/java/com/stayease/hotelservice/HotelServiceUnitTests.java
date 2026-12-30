package com.stayease.hotelservice;

import com.stayease.hotelservice.client.ReservationServiceClient;
import com.stayease.hotelservice.dto.response.RoomImageUploadResponse;
import com.stayease.hotelservice.entity.Room;
import com.stayease.hotelservice.entity.RoomImage;
import com.stayease.hotelservice.entity.RoomStatus;
import com.stayease.hotelservice.entity.RoomType;
import com.stayease.hotelservice.exception.DuplicateResourceException;
import com.stayease.hotelservice.exception.ResourceNotFoundException;
import com.stayease.hotelservice.repository.RoomImageRepository;
import com.stayease.hotelservice.repository.RoomRepository;
import com.stayease.hotelservice.repository.RoomTypeRepository;
import com.stayease.hotelservice.service.RoomImageService;
import com.stayease.hotelservice.service.RoomService;
import com.stayease.hotelservice.service.RoomTypeService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.lang.reflect.Field;
import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class HotelServiceUnitTests {

    private RoomRepository roomRepository;
    private RoomTypeRepository roomTypeRepository;
    private RoomImageRepository roomImageRepository;
    private RoomService roomService;
    private RoomTypeService roomTypeService;
    private RoomImageService roomImageService;

    @BeforeEach
    void setUp() {
        roomRepository = mock(RoomRepository.class);
        roomTypeRepository = mock(RoomTypeRepository.class);
        roomImageRepository = mock(RoomImageRepository.class);
        roomService = new RoomService(roomRepository, roomTypeRepository);
        roomTypeService = new RoomTypeService(roomTypeRepository, roomRepository);
        roomImageService = new RoomImageService(roomImageRepository);
    }

    @Test
    void createRoomRejectsDuplicateNumber() {
        when(roomRepository.existsByRoomNumberIgnoreCase("101")).thenReturn(true);
        Room room = new Room("101", 1, "Nice room", null);

        assertThrows(DuplicateResourceException.class, () -> roomService.createRoom(room, 1L));
        verify(roomRepository, never()).save(any());
    }

    @Test
    void createRoomRejectsMissingRoomType() {
        when(roomRepository.existsByRoomNumberIgnoreCase("202")).thenReturn(false);
        when(roomTypeRepository.findById(99L)).thenReturn(Optional.empty());
        Room room = new Room("202", 2, "Corner room", null);

        assertThrows(ResourceNotFoundException.class, () -> roomService.createRoom(room, 99L));
    }

    @Test
    void createRoomDefaultsNameAndStatus() {
        RoomType rt = new RoomType("Deluxe", "Spacious", 2, new BigDecimal("220.00"));
        setField(rt, "id", 1L);
        when(roomRepository.existsByRoomNumberIgnoreCase("301")).thenReturn(false);
        when(roomTypeRepository.findById(1L)).thenReturn(Optional.of(rt));
        when(roomRepository.save(any(Room.class))).thenAnswer(inv -> inv.getArgument(0));

        Room room = new Room("301", 3, "Garden view", null);
        room.setStatus(null);
        Room saved = roomService.createRoom(room, 1L);

        assertEquals("Room 301", saved.getName());
        assertEquals(RoomStatus.AVAILABLE, saved.getStatus());
        assertEquals(rt, saved.getRoomType());
    }

    @Test
    void deleteRoomTypeBlockedWhenRoomsAssigned() {
        RoomType rt = new RoomType("Suite", "Luxury", 4, new BigDecimal("380.00"));
        setField(rt, "id", 2L);
        when(roomTypeRepository.findById(2L)).thenReturn(Optional.of(rt));
        when(roomRepository.existsByRoomTypeId(2L)).thenReturn(true);

        assertThrows(IllegalStateException.class, () -> roomTypeService.deleteRoomType(2L));
        verify(roomTypeRepository, never()).delete(any());
    }

    @Test
    void uploadRoomImageValidatesAndPersistsSupportedFormats() {
        UUID generatedId = UUID.randomUUID();
        when(roomImageRepository.save(any(RoomImage.class))).thenAnswer(inv -> {
            RoomImage entity = inv.getArgument(0);
            setField(entity, "id", generatedId);
            return entity;
        });

        byte[] pngHeader = new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00};
        MockMultipartFile validPng = new MockMultipartFile(
                "file",
                "deluxe-suite.png",
                "image/png",
                pngHeader
        );

        RoomImageUploadResponse response = roomImageService.upload(validPng);
        assertEquals(generatedId, response.id());
        assertEquals("/api/v1/rooms/images/" + generatedId, response.url());
        assertEquals("image/png", response.contentType());

        MockMultipartFile spoofedFile = new MockMultipartFile(
                "file",
                "fake.jpg",
                "image/jpeg",
                "<html>not-an-image</html>".getBytes()
        );
        assertThrows(IllegalArgumentException.class, () -> roomImageService.upload(spoofedFile));

        MockMultipartFile oversized = new MockMultipartFile(
                "file",
                "huge.png",
                "image/png",
                new byte[(int) RoomImageService.MAX_IMAGE_BYTES + 1]
        );
        assertThrows(IllegalArgumentException.class, () -> roomImageService.upload(oversized));
    }

    @Test
    void syncRoomStatusPreservesMaintenanceAndBlocksAvailableDuringActiveStay() {
        ReservationServiceClient reservationClient = mock(ReservationServiceClient.class);
        RoomService guardedRoomService = new RoomService(
                roomRepository,
                roomTypeRepository,
                reservationClient
        );

        Room maintenanceRoom = new Room("301", 3, "Maintenance", new RoomType());
        setField(maintenanceRoom, "id", 30L);
        maintenanceRoom.setStatus(RoomStatus.MAINTENANCE);
        when(roomRepository.findById(30L)).thenReturn(Optional.of(maintenanceRoom));

        Room unchanged = guardedRoomService.syncRoomStatusFromReservation(30L, RoomStatus.OCCUPIED);
        assertEquals(RoomStatus.MAINTENANCE, unchanged.getStatus());

        Room occupiedRoom = new Room("302", 3, "Occupied", new RoomType());
        setField(occupiedRoom, "id", 31L);
        occupiedRoom.setStatus(RoomStatus.OCCUPIED);
        when(roomRepository.findById(31L)).thenReturn(Optional.of(occupiedRoom));
        when(reservationClient.hasActiveStay(31L)).thenReturn(true);

        assertThrows(IllegalStateException.class, () ->
                guardedRoomService.updateRoomStatus(31L, RoomStatus.AVAILABLE)
        );
    }

    private static void setField(Object target, String fieldName, Object value) {
        try {
            Field f = target.getClass().getDeclaredField(fieldName);
            f.setAccessible(true);
            f.set(target, value);
        } catch (ReflectiveOperationException e) {
            throw new RuntimeException(e);
        }
    }
}
