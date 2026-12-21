/**
 * Spring AI + Ollama Hotel Assistant DTO contracts
 * (PENDING verification against Springdoc OpenAPI).
 */

export type AiMessageRole = "user" | "assistant";

export interface AiChatMessageDto {
  id: string;
  role: AiMessageRole;
  content: string;
  timestamp: string; // ISO-8601
  sources?: string[];
  error?: boolean;
}

export interface AiChatRequest {
  message: string;
  conversationId?: string;
}

export interface AiChatResponse {
  conversationId: string;
  reply: string;
  timestamp: string;
  /** Optional metadata listing backend tools/data sources invoked for grounding. */
  toolsUsed?: string[];
  sources?: string[];
}
