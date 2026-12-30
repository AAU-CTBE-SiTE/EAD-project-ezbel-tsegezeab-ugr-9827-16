package com.stayease.hotelservice.controller;

import com.stayease.hotelservice.dto.request.RoomRequest;
import com.stayease.hotelservice.dto.request.UpdateRoomStatusRequest;
import com.stayease.hotelservice.dto.response.RoomResponse;
import com.stayease.hotelservice.entity.Room;
import com.stayease.hotelservice.entity.RoomStatus;
import com.stayease.hotelservice.service.RoomService;
import com.stayease.hotelservice.service.SettingsService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Locale;

@RestController
@RequestMapping("/api/v1/rooms")
public class RoomController {

    private final RoomService roomService;
    private final SettingsService settingsService;

    public RoomController(RoomService roomService, SettingsService settingsService) {
        this.roomService = roomService;
        this.settingsService = settingsService;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RoomResponse createRoom(@Valid @RequestBody RoomRequest request) {
        Room room = mapRequestToEntity(request);
        return toResponse(roomService.createRoom(room, request.roomTypeId()));
    }

    @GetMapping
    public Page<RoomResponse> getRooms(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) RoomStatus status,
            @RequestParam(required = false) Long roomTypeId,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) Integer capacity,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @PageableDefault(size = 10, sort = "roomNumber") Pageable pageable
    ) {
        return roomService
                .filterRooms(search, status, roomTypeId, category, capacity, minPrice, maxPrice, pageable)
                .map(this::toResponse);
    }

    @GetMapping("/{id}")
    public RoomResponse getRoomById(@PathVariable Long id) {
        return toResponse(roomService.getRoomById(id));
    }

    @PutMapping("/{id}")
    public RoomResponse updateRoom(
            @PathVariable Long id,
            @Valid @RequestBody RoomRequest request
    ) {
        Room updatedRoom = mapRequestToEntity(request);
        return toResponse(roomService.updateRoom(id, updatedRoom, request.roomTypeId()));
    }

    @PatchMapping("/{id}/status")
    public RoomResponse updateRoomStatus(
            @PathVariable Long id,
            @RequestParam(required = false) RoomStatus status,
            @RequestParam(required = false) String source,
            @RequestBody(required = false) UpdateRoomStatusRequest body
    ) {
        RoomStatus resolved = body != null && body.status() != null ? body.status() : status;
        if (resolved == null) {
            throw new IllegalArgumentException("Room status is required.");
        }
        if ("reservation".equalsIgnoreCase(source)) {
            return toResponse(roomService.syncRoomStatusFromReservation(id, resolved));
        }
        return toResponse(roomService.updateRoomStatus(id, resolved));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteRoom(@PathVariable Long id) {
        roomService.deleteRoom(id);
    }

    private Room mapRequestToEntity(RoomRequest request) {
        Room room = new Room(
                request.roomNumber().trim(),
                request.floor(),
                request.description(),
                null
        );
        room.setName(request.name());
        room.setSizeSqm(request.sizeSqm());
        room.setStatus(request.status() != null ? request.status() : RoomStatus.AVAILABLE);
        room.setAmenities(cleanList(request.amenities()));
        room.setImageUrls(cleanList(request.imageUrls()));
        return room;
    }

    private List<String> cleanList(List<String> items) {
        if (items == null) return List.of();
        return items.stream()
                .filter(s -> s != null && !s.isBlank())
                .map(String::trim)
                .toList();
    }

    private RoomResponse toResponse(Room room) {
        String typeName = room.getRoomType().getName();
        String currency = settingsService.getDefaultCurrency();
        return new RoomResponse(
                room.getId(),
                room.getRoomNumber(),
                room.getName() != null && !room.getName().isBlank()
                        ? room.getName()
                        : "Room " + room.getRoomNumber(),
                deriveCategory(typeName),
                room.getFloor(),
                room.getRoomType().getMaxOccupancy(),
                room.getSizeSqm(),
                room.getRoomType().getBasePrice(),
                currency,
                room.getDescription() != null ? room.getDescription() : "",
                room.getStatus(),
                room.getRoomType().getId(),
                typeName,
                room.getAmenities() != null ? room.getAmenities() : List.of(),
                room.getImageUrls() != null ? room.getImageUrls() : List.of()
        );
    }

    private String deriveCategory(String typeName) {
        if (typeName == null) return "SINGLE";
        String upper = typeName.toUpperCase(Locale.ROOT);
        if (upper.contains("SUITE")) return "SUITE";
        if (upper.contains("DELUXE")) return "DELUXE";
        if (upper.contains("DOUBLE") || upper.contains("QUEEN") || upper.contains("KING")) return "DOUBLE";
        return "SINGLE";
    }
}
