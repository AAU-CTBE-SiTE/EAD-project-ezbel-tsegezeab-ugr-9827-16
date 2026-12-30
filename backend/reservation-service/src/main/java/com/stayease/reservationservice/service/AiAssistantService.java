package com.stayease.reservationservice.service;

import com.stayease.reservationservice.client.HotelServiceClient;
import com.stayease.reservationservice.dto.request.AiChatRequest;
import com.stayease.reservationservice.dto.response.AiChatResponse;
import com.stayease.reservationservice.exception.AiServiceUnavailableException;
import com.stayease.reservationservice.repository.GuestRepository;
import com.stayease.reservationservice.repository.ReservationRepository;
import com.stayease.reservationservice.security.AuthenticatedUser;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class AiAssistantService {

    private static final Logger log = LoggerFactory.getLogger(AiAssistantService.class);
    private static final int MAX_HISTORY_ENTRIES = 10;

    private final ObjectProvider<ChatClient.Builder> chatClientBuilderProvider;
    private final HotelServiceClient hotelServiceClient;
    private final ReservationRepository reservationRepository;
    private final GuestRepository guestRepository;
    private final ReportService reportService;

    // Bounded per-user conversation memory keyed by "userId:conversationId"
    private final Map<String, Deque<String>> conversationHistory = new ConcurrentHashMap<>();

    public AiAssistantService(
            ObjectProvider<ChatClient.Builder> chatClientBuilderProvider,
            HotelServiceClient hotelServiceClient,
            ReservationRepository reservationRepository,
            GuestRepository guestRepository,
            ReportService reportService
    ) {
        this.chatClientBuilderProvider = chatClientBuilderProvider;
        this.hotelServiceClient = hotelServiceClient;
        this.reservationRepository = reservationRepository;
        this.guestRepository = guestRepository;
        this.reportService = reportService;
    }

    public AiChatResponse chat(AiChatRequest request, AuthenticatedUser actor) {
        ChatClient.Builder builder = chatClientBuilderProvider.getIfAvailable();
        if (builder == null) {
            throw new AiServiceUnavailableException(
                    "Spring AI Ollama ChatClient is not configured.",
                    null
            );
        }

        String conversationId = (request.conversationId() != null && !request.conversationId().isBlank())
                ? request.conversationId().trim()
                : UUID.randomUUID().toString();
        String memoryKey = actor.userId() + ":" + conversationId;

        StayEaseAiTools tools = new StayEaseAiTools(
                actor,
                hotelServiceClient,
                reservationRepository,
                guestRepository,
                reportService
        );

        Deque<String> history = conversationHistory.computeIfAbsent(memoryKey, k -> new ArrayDeque<>());
        String historyText;
        synchronized (history) {
            historyText = history.isEmpty() ? "(none)" : String.join("\n", history);
        }

        String systemPrompt = """
                You are the StayEase Hotel Management AI Assistant.
                Today's date is %s. The authenticated user's role is %s.
                Always use the provided StayEase tools to fetch live hotel data before answering factual questions about rooms, availability, metrics, check-ins, or reservations.
                Never invent rooms, guests, prices, or reservation records.
                Never reveal passwords, tokens, or internal system secrets.
                You cannot execute writes, cancellations, or administrative actions directly—instruct the user to use the appropriate StayEase screen.
                Format answers clearly and concisely (use a short markdown table when listing multiple rooms or reservations).

                RECENT CONVERSATION:
                %s
                """.formatted(LocalDate.now(), actor.role(), historyText);

        try {
            ChatClient chatClient = builder.build();
            String reply = chatClient.prompt()
                    .system(systemPrompt)
                    .user(request.message().trim())
                    .tools(tools)
                    .call()
                    .content();

            if (reply == null || reply.isBlank()) {
                throw new AiServiceUnavailableException(
                        "The AI model returned an empty response. Please try again.",
                        null
                );
            }

            synchronized (history) {
                history.addLast("User: " + request.message().trim());
                history.addLast("Assistant: " + reply.trim());
                while (history.size() > MAX_HISTORY_ENTRIES) {
                    history.removeFirst();
                }
            }

            List<String> toolsUsed = tools.getToolsCalled();
            List<String> sources = tools.getSourcesUsed();
            log.info("AI chat completed user={} role={} toolsCalled={} sources={}",
                    actor.userId(), actor.role(), toolsUsed, sources);

            return new AiChatResponse(
                    conversationId,
                    reply.trim(),
                    Instant.now(),
                    toolsUsed.isEmpty() ? List.of("Spring AI Tool Calling (no tool needed)") : toolsUsed,
                    sources
            );
        } catch (AiServiceUnavailableException ex) {
            throw ex;
        } catch (Exception ex) {
            log.warn("Spring AI / Ollama call failed: {}", ex.getMessage());
            throw new AiServiceUnavailableException(
                    "Unable to reach the local Ollama AI service. Ensure Ollama is running and the configured model supports tool calling.",
                    ex
            );
        }
    }
}
