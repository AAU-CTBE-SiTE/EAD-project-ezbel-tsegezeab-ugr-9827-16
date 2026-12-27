package com.stayease.hotelservice.service;

import com.stayease.hotelservice.entity.Room;
import com.stayease.hotelservice.entity.RoomStatus;
import com.stayease.hotelservice.entity.RoomType;
import com.stayease.hotelservice.exception.DuplicateResourceException;
import com.stayease.hotelservice.exception.ResourceNotFoundException;
import com.stayease.hotelservice.repository.RoomRepository;
import com.stayease.hotelservice.repository.RoomTypeRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class RoomService {

    private final RoomRepository roomRepository;
    private final RoomTypeRepository roomTypeRepository;

    public RoomService(
            RoomRepository roomRepository,
            RoomTypeRepository roomTypeRepository) {
        this.roomRepository = roomRepository;
        this.roomTypeRepository = roomTypeRepository;
    }

    public Room createRoom(Room room, Long roomTypeId) {

        if (roomRepository.existsByRoomNumberIgnoreCase(room.getRoomNumber())) {
            throw new DuplicateResourceException(
                    "Room number already exists: " + room.getRoomNumber()
            );
        }

        RoomType roomType = roomTypeRepository.findById(roomTypeId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Room type not found with ID: " + roomTypeId
                ));

        room.setRoomType(roomType);

        return roomRepository.save(room);
    }

    @Transactional(readOnly = true)
    public Page<Room> getAllRooms(Pageable pageable) {
        return roomRepository.findAll(pageable);
    }

    @Transactional(readOnly = true)
    public Room getRoomById(Long id) {
        return roomRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Room not found with ID: " + id
                ));
    }

    @Transactional(readOnly = true)
    public Page<Room> getRoomsByStatus(
            RoomStatus status, Pageable pageable) {
        return roomRepository.findByStatus(status, pageable);
    }

    @Transactional(readOnly = true)
    public Page<Room> getRoomsByRoomType(
            Long roomTypeId, Pageable pageable) {

        if (!roomTypeRepository.existsById(roomTypeId)) {
            throw new ResourceNotFoundException(
                    "Room type not found with ID: " + roomTypeId
            );
        }

        return roomRepository.findByRoomTypeId(roomTypeId, pageable);
    }

    @Transactional(readOnly = true)
    public Page<Room> filterRooms(
            RoomStatus status,
            Long roomTypeId,
            Pageable pageable) {

        if (roomTypeId != null && !roomTypeRepository.existsById(roomTypeId)) {
            throw new ResourceNotFoundException(
                    "Room type not found with ID: " + roomTypeId
            );
        }

        if (status != null && roomTypeId != null) {
            return roomRepository.findByStatusAndRoomTypeId(
                    status, roomTypeId, pageable
            );
        }

        if (status != null) {
            return roomRepository.findByStatus(status, pageable);
        }

        if (roomTypeId != null) {
            return roomRepository.findByRoomTypeId(roomTypeId, pageable);
        }

        return roomRepository.findAll(pageable);
    }

    public Room updateRoom(Long id, Room updatedRoom, Long roomTypeId) {

        Room existingRoom = getRoomById(id);

        roomRepository.findByRoomNumberIgnoreCase(updatedRoom.getRoomNumber())
                .filter(room -> !room.getId().equals(id))
                .ifPresent(room -> {
                    throw new DuplicateResourceException(
                            "Room number already exists: " +
                                    updatedRoom.getRoomNumber()
                    );
                });

        RoomType roomType = roomTypeRepository.findById(roomTypeId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Room type not found with ID: " + roomTypeId
                ));

        existingRoom.setRoomNumber(updatedRoom.getRoomNumber());
        existingRoom.setFloor(updatedRoom.getFloor());
        existingRoom.setDescription(updatedRoom.getDescription());
        existingRoom.setRoomType(roomType);

        return roomRepository.save(existingRoom);
    }

    public Room updateRoomStatus(Long id, RoomStatus status) {

        Room room = getRoomById(id);
        room.setStatus(status);

        return roomRepository.save(room);
    }

    public void deleteRoom(Long id) {
        Room room = getRoomById(id);
        roomRepository.delete(room);
    }
}