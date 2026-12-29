package com.stayease.hotelservice;

import com.stayease.hotelservice.entity.Room;
import com.stayease.hotelservice.entity.RoomStatus;
import com.stayease.hotelservice.entity.RoomType;
import com.stayease.hotelservice.exception.DuplicateResourceException;
import com.stayease.hotelservice.exception.ResourceNotFoundException;
import com.stayease.hotelservice.repository.RoomRepository;
import com.stayease.hotelservice.repository.RoomTypeRepository;
import com.stayease.hotelservice.service.RoomService;
import com.stayease.hotelservice.service.RoomTypeService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.lang.reflect.Field;
import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class HotelServiceUnitTests {

    private RoomRepository roomRepository;
    private RoomTypeRepository roomTypeRepository;
    private RoomService roomService;
    private RoomTypeService roomTypeService;

    @BeforeEach
    void setUp() {
        roomRepository = mock(RoomRepository.class);
        roomTypeRepository = mock(RoomTypeRepository.class);
        roomService = new RoomService(roomRepository, roomTypeRepository);
        roomTypeService = new RoomTypeService(roomTypeRepository, roomRepository);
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
