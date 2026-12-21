/**
 * Spring AI + Ollama Hotel Assistant API contract
 * (PENDING backend AI Service implementation).
 */

import { API_PATHS } from "@/lib/constants";
import type { AiChatRequest, AiChatResponse } from "@/types";
import { apiClient } from "./api-client";

export const aiService = {
  sendMessage(payload: AiChatRequest): Promise<AiChatResponse> {
    return apiClient.post<AiChatResponse>(API_PATHS.aiChat, payload);
  },
};
