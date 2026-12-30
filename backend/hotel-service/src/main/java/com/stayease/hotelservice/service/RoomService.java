package com.stayease.hotelservice.service;

import com.stayease.hotelservice.client.ReservationServiceClient;
import com.stayease.hotelservice.entity.Room;
import com.stayease.hotelservice.entity.RoomStatus;
import com.stayease.hotelservice.entity.RoomType;
import com.stayease.hotelservice.exception.DuplicateResourceException;
import com.stayease.hotelservice.exception.ResourceNotFoundException;
import com.stayease.hotelservice.repository.RoomRepository;
import com.stayease.hotelservice.repository.RoomTypeRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Service
@Transactional
public class RoomService {

    private final RoomRepository roomRepository;
    private final RoomTypeRepository roomTypeRepository;
    private final ReservationServiceClient reservationServiceClient;

    public RoomService(
            RoomRepository roomRepository,
            RoomTypeRepository roomTypeRepository) {
        this(roomRepository, roomTypeRepository, null);
    }

    @Autowired
    public RoomService(
            RoomRepository roomRepository,
            RoomTypeRepository roomTypeRepository,
            ReservationServiceClient reservationServiceClient) {
        this.roomRepository = roomRepository;
        this.roomTypeRepository = roomTypeRepository;
        this.reservationServiceClient = reservationServiceClient;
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
        if (room.getName() == null || room.getName().isBlank()) {
            room.setName("Room " + room.getRoomNumber().trim());
        }
        if (room.getStatus() == null) {
            room.setStatus(RoomStatus.AVAILABLE);
        }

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
    public Page<Room> filterRooms(
            String search,
            RoomStatus status,
            Long roomTypeId,
            String category,
            Integer capacity,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            Pageable pageable
    ) {
        if (roomTypeId != null && !roomTypeRepository.existsById(roomTypeId)) {
            throw new ResourceNotFoundException(
                    "Room type not found with ID: " + roomTypeId
            );
        }

        Specification<Room> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (status != null) {
                predicates.add(cb.equal(root.get("status"), status));
            }
            if (roomTypeId != null) {
                predicates.add(cb.equal(root.get("roomType").get("id"), roomTypeId));
            }
            if (category != null && !category.isBlank()) {
                String pattern = "%" + category.trim().toLowerCase() + "%";
                predicates.add(cb.like(cb.lower(root.get("roomType").get("name")), pattern));
            }
            if (capacity != null && capacity > 0) {
                predicates.add(cb.greaterThanOrEqualTo(
                        root.get("roomType").get("maxOccupancy"), capacity
                ));
            }
            if (minPrice != null) {
                predicates.add(cb.greaterThanOrEqualTo(
                        root.get("roomType").get("basePrice"), minPrice
                ));
            }
            if (maxPrice != null) {
                predicates.add(cb.lessThanOrEqualTo(
                        root.get("roomType").get("basePrice"), maxPrice
                ));
            }
            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("roomNumber")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("name"), "")), pattern),
                        cb.like(cb.lower(cb.coalesce(root.get("description"), "")), pattern),
                        cb.like(cb.lower(root.get("roomType").get("name")), pattern)
                ));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return roomRepository.findAll(spec, pageable);
    }

    public Room updateRoom(Long id, Room updatedRoom, Long roomTypeId) {
        Room existingRoom = getRoomById(id);

        roomRepository.findByRoomNumberIgnoreCase(updatedRoom.getRoomNumber())
                .filter(room -> !room.getId().equals(id))
                .ifPresent(room -> {
                    throw new DuplicateResourceException(
                            "Room number already exists: " + updatedRoom.getRoomNumber()
                    );
                });

        RoomType roomType = roomTypeRepository.findById(roomTypeId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Room type not found with ID: " + roomTypeId
                ));

        existingRoom.setRoomNumber(updatedRoom.getRoomNumber().trim());
        existingRoom.setName(
                updatedRoom.getName() != null && !updatedRoom.getName().isBlank()
                        ? updatedRoom.getName().trim()
                        : "Room " + updatedRoom.getRoomNumber().trim()
        );
        existingRoom.setFloor(updatedRoom.getFloor());
        existingRoom.setSizeSqm(updatedRoom.getSizeSqm());
        existingRoom.setDescription(updatedRoom.getDescription());
        existingRoom.setRoomType(roomType);
        if (updatedRoom.getStatus() != null) {
            if (updatedRoom.getStatus() == RoomStatus.AVAILABLE
                    && reservationServiceClient != null
                    && reservationServiceClient.hasActiveStay(id)) {
                throw new IllegalStateException(
                        "Cannot mark room as AVAILABLE while it has an active stay."
                );
            }
            existingRoom.setStatus(updatedRoom.getStatus());
        }
        if (updatedRoom.getAmenities() != null) {
            existingRoom.setAmenities(updatedRoom.getAmenities());
        }
        if (updatedRoom.getImageUrls() != null) {
            existingRoom.setImageUrls(updatedRoom.getImageUrls());
        }

        return roomRepository.save(existingRoom);
    }

    public Room updateRoomStatus(Long id, RoomStatus status) {
        Room room = getRoomById(id);
        if (status == RoomStatus.AVAILABLE
                && reservationServiceClient != null
                && reservationServiceClient.hasActiveStay(id)) {
            throw new IllegalStateException(
                    "Cannot mark room as AVAILABLE while it has an active stay."
            );
        }
        room.setStatus(status);
        return roomRepository.save(room);
    }

    public Room syncRoomStatusFromReservation(Long id, RoomStatus status) {
        Room room = getRoomById(id);
        if (room.getStatus() == RoomStatus.MAINTENANCE
                || room.getStatus() == RoomStatus.INACTIVE) {
            return room;
        }
        room.setStatus(status);
        return roomRepository.save(room);
    }

    public void deleteRoom(Long id) {
        Room room = getRoomById(id);
        roomRepository.delete(room);
    }
}
