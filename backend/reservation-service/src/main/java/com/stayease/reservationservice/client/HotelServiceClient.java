package com.stayease.reservationservice.client;

import com.stayease.reservationservice.dto.response.RoomResponse;
import com.stayease.reservationservice.dto.response.RoomTypeResponse;
import com.stayease.reservationservice.exception.ResourceNotFoundException;
import com.stayease.reservationservice.service.JwtService;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

@Component
public class HotelServiceClient {

    private static final String HOTEL_SERVICE_URL = "http://hotel-service";

    private final RestClient restClient;
    private final JwtService jwtService;

    public HotelServiceClient(
            @Qualifier("hotelLoadBalancedRestClientBuilder") RestClient.Builder restClientBuilder,
            JwtService jwtService
    ) {
        this.restClient = restClientBuilder
                .baseUrl(HOTEL_SERVICE_URL)
                .build();
        this.jwtService = jwtService;
    }

    public RoomResponse getRoomById(Long roomId) {
        try {
            return restClient.get()
                    .uri("/api/v1/rooms/{id}", roomId)
                    .retrieve()
                    .body(RoomResponse.class);
        } catch (HttpClientErrorException.NotFound ex) {
            throw new ResourceNotFoundException("Room not found with ID: " + roomId);
        }
    }

    public RoomTypeResponse getRoomTypeById(Long roomTypeId) {
        try {
            return restClient.get()
                    .uri("/api/v1/room-types/{id}", roomTypeId)
                    .retrieve()
                    .body(RoomTypeResponse.class);
        } catch (HttpClientErrorException.NotFound ex) {
            throw new ResourceNotFoundException("Room type not found with ID: " + roomTypeId);
        }
    }

    public List<RoomResponse> getAllRooms(int size) {
        PagePayload<RoomResponse> page = restClient.get()
                .uri("/api/v1/rooms?page=0&size={size}", size)
                .retrieve()
                .body(new ParameterizedTypeReference<>() {});
        return page != null && page.content() != null ? page.content() : List.of();
    }

    public List<RoomTypeResponse> getAllRoomTypes() {
        List<RoomTypeResponse> types = restClient.get()
                .uri("/api/v1/room-types")
                .retrieve()
                .body(new ParameterizedTypeReference<>() {});
        return types != null ? types : List.of();
    }

    public String getDefaultCurrency() {
        try {
            Map<String, Object> settings = restClient.get()
                    .uri("/api/v1/settings/property")
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {});
            if (settings != null && settings.get("currency") instanceof String c && !c.isBlank()) {
                return c;
            }
        } catch (Exception ignored) {
            // Fallback to USD when property settings cannot be read.
        }
        return "USD";
    }

    public void syncRoomStatus(Long roomId, String status) {
        String serviceToken = jwtService.generateInternalServiceToken();
        restClient.patch()
                .uri("/api/v1/rooms/{id}/status?source=reservation", roomId)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + serviceToken)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("status", status))
                .retrieve()
                .toBodilessEntity();
    }

    private record PagePayload<T>(List<T> content) {}
}
