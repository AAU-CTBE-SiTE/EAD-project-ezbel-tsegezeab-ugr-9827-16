package com.stayease.hotelservice.controller;

import com.stayease.hotelservice.dto.request.RoomTypeRequest;
import com.stayease.hotelservice.dto.response.RoomTypeResponse;
import com.stayease.hotelservice.entity.RoomType;
import com.stayease.hotelservice.service.RoomTypeService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/room-types")
public class RoomTypeController {

    private final RoomTypeService roomTypeService;

    public RoomTypeController(RoomTypeService roomTypeService) {
        this.roomTypeService = roomTypeService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RoomTypeResponse createRoomType(
            @Valid @RequestBody RoomTypeRequest request) {

        RoomType roomType = new RoomType(
                request.name(),
                request.description(),
                request.maxOccupancy(),
                request.basePrice()
        );

        return toResponse(roomTypeService.createRoomType(roomType));
    }

    @GetMapping
    public List<RoomTypeResponse> getAllRoomTypes() {
        return roomTypeService.getAllRoomTypes()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @GetMapping("/{id}")
    public RoomTypeResponse getRoomTypeById(@PathVariable Long id) {
        return toResponse(roomTypeService.getRoomTypeById(id));
    }

    @PutMapping("/{id}")
    public RoomTypeResponse updateRoomType(
            @PathVariable Long id,
            @Valid @RequestBody RoomTypeRequest request) {

        RoomType updatedRoomType = new RoomType(
                request.name(),
                request.description(),
                request.maxOccupancy(),
                request.basePrice()
        );

        return toResponse(
                roomTypeService.updateRoomType(id, updatedRoomType)
        );
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteRoomType(@PathVariable Long id) {
        roomTypeService.deleteRoomType(id);
    }

    private RoomTypeResponse toResponse(RoomType roomType) {
        return new RoomTypeResponse(
                roomType.getId(),
                roomType.getName(),
                roomType.getDescription(),
                roomType.getMaxOccupancy(),
                roomType.getBasePrice()
        );
    }
}