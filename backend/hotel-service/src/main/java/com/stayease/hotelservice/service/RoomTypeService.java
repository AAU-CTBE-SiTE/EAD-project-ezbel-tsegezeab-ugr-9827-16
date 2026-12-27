package com.stayease.hotelservice.service;

import com.stayease.hotelservice.entity.RoomType;
import com.stayease.hotelservice.exception.DuplicateResourceException;
import com.stayease.hotelservice.exception.ResourceNotFoundException;
import com.stayease.hotelservice.repository.RoomRepository;
import com.stayease.hotelservice.repository.RoomTypeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class RoomTypeService {

    private final RoomTypeRepository roomTypeRepository;
    private final RoomRepository roomRepository;

    public RoomTypeService(
            RoomTypeRepository roomTypeRepository,
            RoomRepository roomRepository) {
        this.roomTypeRepository = roomTypeRepository;
        this.roomRepository = roomRepository;
    }

    public RoomType createRoomType(RoomType roomType) {

        if (roomTypeRepository.existsByNameIgnoreCase(roomType.getName())) {
            throw new DuplicateResourceException(
                    "Room type already exists: " + roomType.getName()
            );
        }

        return roomTypeRepository.save(roomType);
    }

    @Transactional(readOnly = true)
    public List<RoomType> getAllRoomTypes() {
        return roomTypeRepository.findAll();
    }

    @Transactional(readOnly = true)
    public RoomType getRoomTypeById(Long id) {
        return roomTypeRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Room type not found with ID: " + id
                ));
    }

    public RoomType updateRoomType(Long id, RoomType updatedRoomType) {

        RoomType existingRoomType = getRoomTypeById(id);

        roomTypeRepository.findByNameIgnoreCase(updatedRoomType.getName())
                .filter(roomType -> !roomType.getId().equals(id))
                .ifPresent(roomType -> {
                    throw new DuplicateResourceException(
                            "Room type already exists: " + updatedRoomType.getName()
                    );
                });

        existingRoomType.setName(updatedRoomType.getName());
        existingRoomType.setDescription(updatedRoomType.getDescription());
        existingRoomType.setMaxOccupancy(updatedRoomType.getMaxOccupancy());
        existingRoomType.setBasePrice(updatedRoomType.getBasePrice());

        return roomTypeRepository.save(existingRoomType);
    }

    public void deleteRoomType(Long id) {

        RoomType roomType = getRoomTypeById(id);

        if (roomRepository.existsByRoomTypeId(id)) {
            throw new IllegalStateException(
                    "Cannot delete a room type that is assigned to rooms."
            );
        }

        roomTypeRepository.delete(roomType);
    }
}