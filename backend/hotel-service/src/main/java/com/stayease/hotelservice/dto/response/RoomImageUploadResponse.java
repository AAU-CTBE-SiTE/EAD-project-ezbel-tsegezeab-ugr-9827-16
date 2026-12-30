package com.stayease.hotelservice.dto.response;

import java.util.UUID;

public record RoomImageUploadResponse(
        UUID id,
        String url,
        String contentType,
        String originalFilename,
        long sizeBytes
) {
}
