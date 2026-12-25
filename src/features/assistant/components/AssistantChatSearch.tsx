"use client";

import { useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";

import { AppModal } from "@/components/ui/app-modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { searchAssistantMessages } from "@/src/features/assistant/api/assistantApi";
import { assistantKeys } from "@/src/features/assistant/constants/queryKeys";

export function AssistantChatSearch({ conversationId }: { conversationId: string }) {
  const t = useTranslations("assistant.chatSearch");
  const format = useFormatter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const search = useInfiniteQuery({
    queryKey: [...assistantKeys.session(conversationId), "search", query],
    queryFn: ({ pageParam }) => searchAssistantMessages(conversationId, query, pageParam),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => lastPage.messages.hasMore ? lastPage.messages.page + 1 : undefined,
    enabled: open && Boolean(query),
    retry: false,
  });
  const results = Array.from(new Map(search.data?.pages.flatMap((page) =>
    [...page.messages.items].reverse().map((message) => [message.id, message] as const)
  )).values());

  return (
    <>
      <Button type="button" variant="outline" size="icon-touch" aria-label={t("title")} title={t("title")} onClick={() => setOpen(true)}>
        <Search aria-hidden="true" />
      </Button>
      <AppModal open={open} onOpenChange={setOpen} title={t("title")} description={t("description")} size="lg">
        <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
          event.preventDefault();
          if (text.trim()) setQuery(text.trim());
        }}>
          <div className="min-w-0 flex-1 space-y-1">
            <label htmlFor="assistant-chat-search" className="text-sm font-medium">{t("keyword")}</label>
            <Input id="assistant-chat-search" type="search" className="min-h-11" value={text} maxLength={120} onChange={(event) => setText(event.target.value)} />
          </div>
          <Button type="submit" size="touch" disabled={!text.trim()}>{t("submit")}</Button>
        </form>
        {query ? (
          <div className="mt-4 space-y-3">
            {search.isPending ? <p role="status" className="text-sm text-muted-foreground">{t("loading")}</p> : null}
            {search.isError ? (
              <div className="space-y-2">
                <p role="alert" className="text-sm text-coral-strong">{t("error")}</p>
                <Button variant="outline" size="touch" onClick={() => void (search.isFetchNextPageError ? search.fetchNextPage() : search.refetch())}>{t("retry")}</Button>
              </div>
            ) : null}
            {search.isSuccess && !results.length ? <p role="status" className="text-sm text-muted-foreground">{t("empty")}</p> : null}
            {results.length ? (
              <ul aria-label={t("results")} className="space-y-2">
                {results.map((message) => (
                  <li key={message.id} className="rounded-lg border border-border bg-card p-3">
                    <p className="text-xs text-muted-foreground">{t(message.role === "USER" ? "user" : "assistant")} · {format.dateTime(new Date(message.createdAt), { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" })}</p>
                    <p className="mt-1 whitespace-pre-wrap break-words text-sm tabular-nums">{message.content}</p>
                  </li>
                ))}
              </ul>
            ) : null}
            {search.hasNextPage && !search.isFetchNextPageError ? (
              <Button variant="outline" size="touch" disabled={search.isFetching} onClick={() => void search.fetchNextPage()}>{search.isFetchingNextPage ? t("loading") : t("more")}</Button>
            ) : null}
          </div>
        ) : null}
      </AppModal>
    </>
  );
}
