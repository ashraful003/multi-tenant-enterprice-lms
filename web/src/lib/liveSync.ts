/**
 * Many screens show records other accounts change too. `onLiveSync` calls `reload` when the tab comes
 * back into view and every `intervalMs` while it is visible — but never while the person is typing,
 * so a form they are filling in is never reset. Returns the unsubscribe function (for useEffect).
 */
export const LIVE_SYNC_MS = 20_000;

function isTyping() {
  const el = document.activeElement as HTMLElement | null;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
}

export function onLiveSync(reload: () => void, intervalMs = LIVE_SYNC_MS): () => void {
  const sync = () => {
    if (document.visibilityState === "visible" && !isTyping()) reload();
  };
  const timer = window.setInterval(sync, intervalMs);
  document.addEventListener("visibilitychange", sync);
  window.addEventListener("focus", sync);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", sync);
    window.removeEventListener("focus", sync);
  };
}
