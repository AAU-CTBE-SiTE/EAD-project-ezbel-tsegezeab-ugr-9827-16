package com.stayease.hotelservice.controller;

import com.stayease.hotelservice.dto.request.RoomRequest;
import com.stayease.hotelservice.dto.response.RoomResponse;
import com.stayease.hotelservice.entity.Room;
import com.stayease.hotelservice.entity.RoomStatus;
import com.stayease.hotelservice.service.RoomService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/rooms")
public class RoomController {

    private final RoomService roomService;

    public RoomController(RoomService roomService) {
        this.roomService = roomService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RoomResponse createRoom(
            @Valid @RequestBody RoomRequest request) {

        Room room = new Room(
                request.roomNumber(),
                request.floor(),
                request.description(),
                null
        );

        return toResponse(
                roomService.createRoom(room, request.roomTypeId())
        );
    }

    @GetMapping
    public Page<RoomResponse> getRooms(
            @RequestParam(required = false) RoomStatus status,
            @RequestParam(required = false) Long roomTypeId,
            @PageableDefault(size = 10, sort = "roomNumber")
            Pageable pageable) {

        return roomService.filterRooms(status, roomTypeId, pageable)
                .map(this::toResponse);
    }

    @GetMapping("/{id}")
    public RoomResponse getRoomById(@PathVariable Long id) {
        return toResponse(roomService.getRoomById(id));
    }

    @PutMapping("/{id}")
    public RoomResponse updateRoom(
            @PathVariable Long id,
            @Valid @RequestBody RoomRequest request) {

        Room updatedRoom = new Room(
                request.roomNumber(),
                request.floor(),
                request.description(),
                null
        );

        return toResponse(
                roomService.updateRoom(id, updatedRoom, request.roomTypeId())
        );
    }

    @PatchMapping("/{id}/status")
    public RoomResponse updateRoomStatus(
            @PathVariable Long id,
            @RequestParam RoomStatus status) {

        return toResponse(roomService.updateRoomStatus(id, status));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteRoom(@PathVariable Long id) {
        roomService.deleteRoom(id);
    }

    private RoomResponse toResponse(Room room) {
        return new RoomResponse(
                room.getId(),
                room.getRoomNumber(),
                room.getFloor(),
                room.getDescription(),
                room.getStatus(),
                room.getRoomType().getId(),
                room.getRoomType().getName()
        );
    }
}