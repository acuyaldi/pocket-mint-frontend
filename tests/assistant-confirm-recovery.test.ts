import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createElement, useState } from "react";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";

import type { DraftConfirmOverrides } from "@/src/features/assistant/api/assistantApi";
import { useAssistantConversationFlow } from "@/src/features/assistant/hooks/useAssistantConversationFlow";

const { requests, params } = vi.hoisted(() => ({ requests: vi.fn(), params: new URLSearchParams({ conversationId: "c1" }) }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => params,
}));

vi.mock("@/src/features/assistant/hooks/useAssistantDraft", () => ({
  // Expose the last mutation variables even after a transport failure, as TanStack Query does.
  useConfirmAssistantDraft: () => {
    const [variables, setVariables] = useState<{ draftId: string; overrides?: DraftConfirmOverrides }>();
    return {
      variables,
      isPending: false,
      mutate: (request: NonNullable<typeof variables>, callbacks: { onError: (error: Error) => void }) => {
        setVariables(request);
        requests(request);
        callbacks.onError(new Error("connection lost before the response"));
      },
    };
  },
  useCancelAssistantDraft: () => ({}),
}));

vi.mock("@/src/features/assistant/hooks/useAssistantMessages", () => ({
  useSendAssistantMessage: () => ({}),
  useSelectAssistantClarification: () => ({}),
  useCancelAssistantClarification: () => ({}),
}));

vi.mock("@/src/features/assistant/hooks/useAssistantSession", () => ({
  useAssistantSession: () => ({ data: { conversation: { status: "ACTIVE" }, turns: [{ id: "turn", intent: "transaction.create" }], messages: { items: [] } } }),
  useAssistantRecoveryState: () => ({ data: { pendingDraft: {
    draftId: "d1",
    status: "PENDING_CONFIRMATION",
    preview: { type: "EXPENSE", amount: "20000", walletId: "gopay", categoryId: "food", date: "2026-12-23" },
  } } }),
}));

vi.mock("@/src/features/assistant/hooks/useAssistantReconciliation", () => ({
  useAssistantReconciliation: () => ({ reconcile: vi.fn() }),
}));

it.each(["in-memory draft", "recovered draft"])("replays corrected values after a lost response for a %s", (source) => {
  requests.mockClear();
  params.delete("draft");
  if (source === "in-memory draft") {
    params.set("draft", JSON.stringify({
      draftId: "d1", status: "PENDING_CONFIRMATION", expiresAt: "2026-12-23T14:30:00Z",
      confirmationRequired: true, renderedText: "Draft",
      preview: { type: "EXPENSE", amount: "20000", walletId: "gopay", categoryId: "food", category: "Food", date: "2026-12-23", transactionDate: "2026-12-23" },
    }));
  }

  const overrides = { amount: 35000, walletId: "bca" };
  const onSuccess = vi.fn();
  const onError = vi.fn();
  const tErrors = (key: string) => key;
  function Probe() {
    const flow = useAssistantConversationFlow();
    const [step, setStep] = useState(0);
    if (step === 0) {
      setStep(1);
      flow.confirm(overrides, tErrors, onSuccess, onError);
    } else if (step === 1 && flow.recoveryState.kind === "actionOutcomeUnknown") {
      setStep(2);
      flow.retryOutcomeAction(tErrors, onSuccess, onError);
    }
    return null;
  }

  renderToString(createElement(QueryClientProvider, { client: new QueryClient() }, createElement(Probe)));
  expect(requests.mock.calls).toEqual([[{ draftId: "d1", overrides }], [{ draftId: "d1", overrides }]]);
  expect(onSuccess).not.toHaveBeenCalled();
  expect(onError).not.toHaveBeenCalled();
});
