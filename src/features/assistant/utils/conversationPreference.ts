function keyFor(userId: string) {
  return `pocket-mint:assistant-conversation:${userId}`;
}

/** Keep only the last conversation ID, scoped to this signed-in account and browser tab. */
export function readRememberedConversation(userId: string): string | null {
  try {
    const id = window.sessionStorage.getItem(keyFor(userId));
    return id && /^[a-z0-9_-]{1,128}$/i.test(id) ? id : null;
  } catch {
    return null;
  }
}

export function writeRememberedConversation(userId: string, id: string | null) {
  try {
    if (id) window.sessionStorage.setItem(keyFor(userId), id);
    else window.sessionStorage.removeItem(keyFor(userId));
  } catch {
    // Storage may be unavailable; the explicit conversation URL still works.
  }
}
