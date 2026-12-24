import { Loader2, TriangleAlert } from "lucide-react";
import { AssistantMessage, type AssistantMessageLabels } from "./AssistantMessage";
import type { AssistantChannel, AssistantDeliveryStatus, AssistantMessage as AssistantMessageDto, AssistantTurn } from "@/src/types/assistant";

interface AssistantMessageListProps {
  /** Persisted messages only, backend order preserved (ascending `createdAt`). */
  messages: AssistantMessageDto[];
  isLoading: boolean;
  errorMessage: string | null;
  loadingLabel: string;
  errorRetryLabel: string;
  onRetry: () => void;
  messageLabels: AssistantMessageLabels;
  /** aria-label for the semantic message list region. */
  listLabel: string;
  /** Turn id -> channel (Phase 30), so a message can show its originating channel without the backend denormalizing it onto every message row. */
  turnChannelById?: Record<string, AssistantChannel>;
  /** Turn id -> channel delivery status (Phase 31), same denormalization-avoidance reasoning as `turnChannelById`. */
  turnDeliveryStatusById?: Record<string, AssistantDeliveryStatus>;
  turns?: AssistantTurn[];
}

/**
 * Persisted conversation history. Only real `USER`/`ASSISTANT` backend
 * messages are rendered here — transient clarification/draft/pending items
 * are composed alongside this by `AssistantConversation`, never merged into
 * this list as fake messages.
 */
export function AssistantMessageList({
  messages,
  isLoading,
  errorMessage,
  loadingLabel,
  errorRetryLabel,
  onRetry,
  messageLabels,
  listLabel,
  turnChannelById,
  turnDeliveryStatusById,
  turns,
}: AssistantMessageListProps) {
  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        {loadingLabel}
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div role="alert" className="flex flex-col gap-3 rounded-xl border border-coral/30 bg-coral/10 p-4 text-sm text-coral-strong">
        <span className="flex items-center gap-2">
          <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
          {errorMessage}
        </span>
        <button type="button" onClick={onRetry} className="self-start text-xs font-semibold underline underline-offset-2">
          {errorRetryLabel}
        </button>
      </div>
    );
  }

  if (messages.length === 0) return null;

  const receiptTurnIds = new Set(turns?.filter((turn) => turn.intent === "transaction.create.confirm" && turn.status === "SUCCEEDED").map((turn) => turn.id));
  const assistantReplyTurnIds = new Set(messages.filter((message) => message.role === "ASSISTANT").map((message) => message.turnId));

  return (
    <ul aria-label={listLabel} className="flex flex-col gap-4">
      {messages.map((message) => {
        const confirmed = receiptTurnIds.has(message.turnId);
        const legacyConfirmation = confirmed && message.role === "USER" && message.source === "CANONICAL_FALLBACK";
        if (legacyConfirmation && assistantReplyTurnIds.has(message.turnId)) return null;

        return (
          <AssistantMessage
            key={message.id}
            message={legacyConfirmation ? { role: "ASSISTANT", content: messageLabels.transactionSaved ?? "Transaction saved." } : message}
            labels={messageLabels}
            channel={turnChannelById?.[message.turnId]}
            deliveryStatus={turnDeliveryStatusById?.[message.turnId]}
            isTransactionReceipt={confirmed && (legacyConfirmation || message.role === "ASSISTANT")}
          />
        );
      })}
    </ul>
  );
}
