package com.stayease.reservationservice.dto.response;

import java.time.Instant;
import java.util.List;

public record AiChatResponse(
        String conversationId,
        String reply,
        Instant timestamp,
        List<String> toolsUsed,
        List<String> sources
) {
}
