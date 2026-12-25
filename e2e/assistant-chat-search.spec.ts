import { expect, test } from "@playwright/test";
import { API_BASE_URL, apiHeaders, cancelDraftViaApi, ensureTestWallet, getExpenseCategory, getTestAccessToken, seedAssistantDraft } from "./helpers/backend";

test("finds a saved transaction outside the loaded chat page", async ({ page, request }) => {
  test.setTimeout(90_000);
  const token = await getTestAccessToken();
  const wallet = await ensureTestWallet(token);
  const category = await getExpenseCategory(token);
  const note = `E2E Search Kopi ${Date.now()}`;
  const fixture = { walletName: wallet.name, categoryId: category.id, amount: "100" };
  const first = await seedAssistantDraft(token, { ...fixture, description: note });
  const draftId = (first.data as { draftId: string }).draftId;
  const confirm = await request.post(`${API_BASE_URL}/assistant/drafts/${draftId}/confirm`, {
    headers: { ...apiHeaders(token), "Idempotency-Key": `e2e-chat-search-${Date.now()}` },
    data: {},
  });
  expect(confirm.ok()).toBe(true);
  const newer = await seedAssistantDraft(token, { ...fixture, conversationId: first.conversationId, description: "Newer draft" });
  await cancelDraftViaApi(token, (newer.data as { draftId: string }).draftId);

  const chatUrl = `/assistant?conversationId=${first.conversationId}`;
  // Use a one-message first page while keeping the real backend and search API.
  await page.route(`**/assistant/conversations/${first.conversationId}?*`, async (route) => {
    const url = new URL(route.request().url());
    if (!url.searchParams.has("q")) url.searchParams.set("limit", "1");
    await route.continue({ url: url.href });
  });
  await page.goto(chatUrl);
  await expect(page.getByRole("button", { name: "Load older messages" })).toBeVisible();
  await expect(page.getByText(note, { exact: false })).toHaveCount(0);

  await page.getByRole("button", { name: "Search this chat" }).click();
  const dialog = page.getByRole("dialog", { name: "Search this chat" });
  const keyword = dialog.getByRole("searchbox", { name: "Keyword" });
  await keyword.fill(note.toUpperCase());
  await keyword.press("Enter");
  const results = dialog.getByRole("list", { name: "Matching messages" });
  await expect(results.getByText(/Transaksi tersimpan.*E2E Search Kopi/)).toBeVisible();

  await keyword.fill(`${note} nonexistent`);
  await dialog.getByRole("button", { name: "Search", exact: true }).click();
  await expect(dialog.getByText("No matching messages.")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(page).toHaveURL(new RegExp(`${first.conversationId}$`));
  await expect(page.locator("#assistant-instruction")).toBeEnabled();
});
