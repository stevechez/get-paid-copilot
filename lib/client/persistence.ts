import type { InvestigationResult } from "@/lib/domain/types";

export type PersistedInvoiceState = {
  diagnosed: boolean;
  investigation: InvestigationResult | null;
  draftText: string;
  showDraft: boolean;
  followedUp: boolean;
};

const KEY_PREFIX = "gpc:invoice:";

export function loadInvoiceState(id: string): PersistedInvoiceState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY_PREFIX + id);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return null;
    return {
      diagnosed: Boolean(parsed.diagnosed),
      investigation: parsed.investigation ?? null,
      draftText: typeof parsed.draftText === "string" ? parsed.draftText : "",
      showDraft: Boolean(parsed.showDraft),
      followedUp: Boolean(parsed.followedUp)
    };
  } catch {
    return null;
  }
}

export function saveInvoiceState(id: string, state: PersistedInvoiceState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY_PREFIX + id, JSON.stringify(state));
  } catch {
    // localStorage unavailable (quota, private mode, disabled) — fail soft, same as
    // the rest of this app's error handling philosophy.
  }
}
