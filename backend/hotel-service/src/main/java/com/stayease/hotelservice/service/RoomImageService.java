package com.stayease.hotelservice.service;

import com.stayease.hotelservice.dto.response.RoomImageUploadResponse;
import com.stayease.hotelservice.entity.RoomImage;
import com.stayease.hotelservice.exception.ResourceNotFoundException;
import com.stayease.hotelservice.repository.RoomImageRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
@Transactional
public class RoomImageService {

    public static final long MAX_IMAGE_BYTES = 5L * 1024L * 1024L;
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/jpeg",
            "image/png",
            "image/webp"
    );

    private final RoomImageRepository roomImageRepository;

    public RoomImageService(RoomImageRepository roomImageRepository) {
        this.roomImageRepository = roomImageRepository;
    }

    public RoomImageUploadResponse upload(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Please select an image file to upload.");
        }
        if (file.getSize() > MAX_IMAGE_BYTES) {
            throw new IllegalArgumentException("Image file must not exceed 5 MB.");
        }

        String contentType = normalizeContentType(file.getContentType());
        if (!ALLOWED_CONTENT_TYPES.contains(contentType)) {
            throw new IllegalArgumentException("Only JPEG, PNG, and WebP room images are supported.");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new IllegalArgumentException("Unable to read the uploaded image file.");
        }

        if (bytes.length == 0) {
            throw new IllegalArgumentException("Uploaded image file is empty.");
        }
        if (bytes.length > MAX_IMAGE_BYTES) {
            throw new IllegalArgumentException("Image file must not exceed 5 MB.");
        }
        if (!matchesImageSignature(contentType, bytes)) {
            throw new IllegalArgumentException(
                    "Uploaded file content does not match a valid JPEG, PNG, or WebP image."
            );
        }

        String safeFilename = sanitizeFilename(file.getOriginalFilename(), contentType);

        RoomImage image = new RoomImage();
        image.setOriginalFilename(safeFilename);
        image.setContentType(contentType);
        image.setSizeBytes(bytes.length);
        image.setData(bytes);

        RoomImage saved = roomImageRepository.save(image);
        return new RoomImageUploadResponse(
                saved.getId(),
                "/api/v1/rooms/images/" + saved.getId(),
                saved.getContentType(),
                saved.getOriginalFilename(),
                saved.getSizeBytes()
        );
    }

    @Transactional(readOnly = true)
    public RoomImage getById(UUID id) {
        return roomImageRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Room image not found."));
    }

    public void delete(UUID id) {
        if (!roomImageRepository.existsById(id)) {
            throw new ResourceNotFoundException("Room image not found.");
        }
        roomImageRepository.deleteById(id);
    }

    private String normalizeContentType(String contentType) {
        if (contentType == null) return "";
        String normalized = contentType.trim().toLowerCase(Locale.ROOT);
        if ("image/jpg".equals(normalized)) {
            return "image/jpeg";
        }
        return normalized;
    }

    private String sanitizeFilename(String originalFilename, String contentType) {
        if (originalFilename == null || originalFilename.isBlank()) {
            return "room-photo." + extensionFor(contentType);
        }
        String baseName = originalFilename
                .replace('\\', '/')
                .substring(originalFilename.replace('\\', '/').lastIndexOf('/') + 1)
                .trim();
        if (baseName.isEmpty()) {
            return "room-photo." + extensionFor(contentType);
        }
        return baseName.length() > 250 ? baseName.substring(0, 250) : baseName;
    }

    private String extensionFor(String contentType) {
        return switch (contentType) {
            case "image/png" -> "png";
            case "image/webp" -> "webp";
            default -> "jpg";
        };
    }

    private boolean matchesImageSignature(String contentType, byte[] bytes) {
        return switch (contentType) {
            case "image/jpeg" -> bytes.length >= 3
                    && (bytes[0] & 0xFF) == 0xFF
                    && (bytes[1] & 0xFF) == 0xD8
                    && (bytes[2] & 0xFF) == 0xFF;
            case "image/png" -> bytes.length >= 8
                    && (bytes[0] & 0xFF) == 0x89
                    && bytes[1] == 0x50
                    && bytes[2] == 0x4E
                    && bytes[3] == 0x47
                    && bytes[4] == 0x0D
                    && bytes[5] == 0x0A
                    && bytes[6] == 0x1A
                    && bytes[7] == 0x0A;
            case "image/webp" -> bytes.length >= 12
                    && bytes[0] == 'R'
                    && bytes[1] == 'I'
                    && bytes[2] == 'F'
                    && bytes[3] == 'F'
                    && bytes[8] == 'W'
                    && bytes[9] == 'E'
                    && bytes[10] == 'B'
                    && bytes[11] == 'P';
            default -> false;
        };
    }
}
