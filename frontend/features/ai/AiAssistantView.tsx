"use client";

import { useRef, useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  Bell,
  Loader2,
  RotateCcw,
  Send,
} from "lucide-react";
import { Button, Card, ErrorMessage } from "@/components/ui";
import { formatTime } from "@/lib/utils";
import { aiService, ApiError } from "@/services";
import type { AiChatMessageDto } from "@/types";

const SUGGESTED_PROMPTS = [
  "How many rooms are available?",
  "What reservations are scheduled for today?",
  "Show me pending reservations.",
  "What is the current occupancy rate?",
] as const;

export function AiAssistantView() {
  const [messages, setMessages] = useState<AiChatMessageDto[]>([]);
  const [conversationId, setConversationId] = useState<string | undefined>(
    undefined
  );
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const messageSeqRef = useRef(0);

  const createMessageId = (prefix: string): string => {
    messageSeqRef.current += 1;
    return `${prefix}-${messageSeqRef.current}`;
  };

  const sendPrompt = async (rawMessage: string) => {
    const messageText = rawMessage.trim();
    if (!messageText || isSending) return;

    setError(null);
    setInput("");

    const userMessage: AiChatMessageDto = {
      id: createMessageId("user"),
      role: "user",
      content: messageText,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setIsSending(true);

    try {
      const response = await aiService.sendMessage({
        message: messageText,
        conversationId,
      });

      setConversationId(response.conversationId);
      const sources = [
        ...(response.toolsUsed ?? []),
        ...(response.sources ?? []),
      ];

      const assistantMessage: AiChatMessageDto = {
        id: createMessageId("assistant"),
        role: "assistant",
        content: response.reply,
        timestamp: response.timestamp || new Date().toISOString(),
        sources: sources.length > 0 ? sources : undefined,
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      const errorMessage =
        err instanceof ApiError
          ? err.message
          : "Unable to reach the StayEase AI Service via the API Gateway. Please ensure Spring AI and Ollama are running.";

      setError(errorMessage);
      setMessages((prev) => [
        ...prev,
        {
          id: createMessageId("error"),
          role: "assistant",
          content: errorMessage,
          timestamp: new Date().toISOString(),
          error: true,
        },
      ]);
    } finally {
      setIsSending(false);
      window.setTimeout(() => {
        endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      }, 50);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void sendPrompt(input);
  };

  const handleClear = () => {
    setMessages([]);
    setConversationId(undefined);
    setError(null);
    setInput("");
  };

  return (
    <div className="space-y-6">
      {/* Header matching AIassistance.png */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="font-sans text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
            A little insight. A smarter day.
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Your hotel&apos;s information, one thoughtful question away.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={handleClear}
          disabled={messages.length === 0 && !error}
          leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
          className="self-start sm:self-auto"
        >
          Clear conversation
        </Button>
      </div>

      {/* Chat Container matching AIassistance.png */}
      <Card className="mx-auto flex min-h-[540px] max-w-4xl flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-border/80 px-5 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sage text-primary">
              <Bell className="h-4 w-4" strokeWidth={1.7} aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-sans text-sm font-semibold text-foreground">
                StayEase Assistant
              </h2>
              <p className="text-[11px] text-muted">
                Connected to the Spring AI Service via API Gateway
              </p>
            </div>
          </div>
          {conversationId ? (
            <span className="hidden rounded-full border border-border bg-background px-2.5 py-0.5 text-[10px] font-medium text-muted sm:inline-flex">
              Session active
            </span>
          ) : null}
        </div>

        {/* Messages / Empty State */}
        <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-8">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sage text-primary">
                <Bell className="h-6 w-6" strokeWidth={1.6} aria-hidden="true" />
              </div>
              <p className="mt-6 text-[10px] font-semibold tracking-[0.2em] text-muted uppercase">
                Hospitality, with a helping hand
              </p>
              <h3 className="mt-2 font-sans text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
                What can I help you with today?
              </h3>
              <p className="mt-2.5 max-w-sm text-xs leading-relaxed text-muted sm:text-sm">
                Find a room, plan for an arrival, or get a clearer picture of
                your property. Just ask.
              </p>

              <div className="mt-8 grid w-full max-w-xl gap-3 sm:grid-cols-2">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={isSending}
                    onClick={() => void sendPrompt(prompt)}
                    className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-border bg-background/70 px-4 py-3 text-left text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-sage/40 disabled:opacity-55"
                  >
                    <span>{prompt}</span>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 shrink-0 text-muted"
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      isUser ? "items-end" : "items-start"
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[75%] ${
                        isUser
                          ? "rounded-br-sm bg-primary text-white"
                          : msg.error
                            ? "rounded-bl-sm border border-status-red-border bg-status-red-bg text-status-red-fg"
                            : "rounded-bl-sm border border-border bg-background text-foreground"
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                      {msg.sources && msg.sources.length > 0 ? (
                        <div className="mt-2.5 flex flex-wrap gap-1.5 border-t border-border/60 pt-2">
                          {msg.sources.map((src, idx) => (
                            <span
                              key={`${src}-${idx}`}
                              className="rounded bg-surface px-1.5 py-0.5 text-[10px] font-medium text-muted"
                            >
                              {src}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                    <span className="mt-1 px-1 text-[10px] text-muted">
                      {formatTime(msg.timestamp)}
                    </span>
                  </div>
                );
              })}

              {isSending ? (
                <div className="flex items-center gap-2 text-xs text-muted">
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin text-primary"
                    aria-hidden="true"
                  />
                  <span>Waiting for StayEase AI Service response...</span>
                </div>
              ) : null}
              <div ref={endRef} />
            </div>
          )}
        </div>

        {/* Input Composer */}
        <div className="border-t border-border/80 bg-surface p-4 sm:p-5">
          {error ? (
            <ErrorMessage
              title="AI Service request failed"
              message={error}
              onRetry={() => setError(null)}
              retryLabel="Dismiss"
              className="mb-3"
            />
          ) : null}

          <form
            onSubmit={handleSubmit}
            className="flex items-end gap-2 rounded-xl border border-border bg-background/50 p-2 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15"
          >
            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  void sendPrompt(input);
                }
              }}
              placeholder="Ask about your rooms, reservations, or guests..."
              aria-label="Ask StayEase Assistant"
              disabled={isSending}
              className="w-full resize-none bg-transparent px-2.5 py-1.5 text-sm text-foreground placeholder:text-subtle focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              aria-label="Send message"
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-primary text-white transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-45"
            >
              {isSending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </form>
        </div>
      </Card>
    </div>
  );
}
