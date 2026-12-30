package com.stayease.hotelservice.client;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.Map;

@Component
public class ReservationServiceClient {

    private static final String RESERVATION_SERVICE_URL = "http://reservation-service";

    private final RestClient restClient;

    public ReservationServiceClient(
            @Qualifier("reservationLoadBalancedRestClientBuilder") RestClient.Builder restClientBuilder
    ) {
        this.restClient = restClientBuilder
                .baseUrl(RESERVATION_SERVICE_URL)
                .build();
    }

    public boolean hasActiveStay(Long roomId) {
        try {
            Map<String, Boolean> body = restClient.get()
                    .uri("/api/v1/reservations/rooms/{roomId}/active-stay", roomId)
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {});
            return body != null && Boolean.TRUE.equals(body.get("hasActiveStay"));
        } catch (Exception ignored) {
            return false;
        }
    }
}
