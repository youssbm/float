import type { Result } from '../shared/messages';
import type { Settings } from '../shared/settings';
import type { From } from './search';
import { toUrl } from './url';

/** Google's suggestion endpoint; the Firefox client is the one that answers plain JSON, with no key. */
const GOOGLE = 'https://suggestqueries.google.com/complete/search?client=firefox&q=';
/** Tests point suggestions at a local server through this key in `chrome.storage.local`. */
export const SUGGEST_URL_KEY = 'float:suggestUrl';
/** Longest text sent: a long paste isn't a search being typed. */
export const MAX_SUGGEST_LENGTH = 100;
const MAX_SUGGESTIONS = 5;
const TIMEOUT_MS = 2000;

let inflight: AbortController | undefined;

/**
 * Whether typed text may be sent for suggestions: never from incognito, for a URL, or when
 * they're off. (A bang or scope is the palette's own mode: the caller leaves those out.)
 */
export const mayAskSuggestions = (text: string, settings: Settings, from: From): boolean =>
  settings.suggestions && !from?.incognito && !!text.trim() && text.trim().length <= MAX_SUGGEST_LENGTH && !toUrl(text);

/**
 * Google's search suggestions for `text`, as rows that search for them. Sent without cookies,
 * and at most one request at a time: a newer one drops the older. Empty on any failure.
 */
export async function suggest(text: string, settings: Settings, from: From): Promise<Result[]> {
  if (!mayAskSuggestions(text, settings, from)) return [];
  inflight?.abort();
  const controller = (inflight = new AbortController());
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const base = ((await chrome.storage.local.get(SUGGEST_URL_KEY))[SUGGEST_URL_KEY] as string | undefined) ?? GOOGLE;
    const res = await fetch(base + encodeURIComponent(text.trim()), { credentials: 'omit', signal: controller.signal });
    const data: unknown = await res.json();
    const list = Array.isArray(data) && Array.isArray(data[1]) ? (data[1] as unknown[]) : [];
    return list
      .filter((s): s is string => typeof s === 'string' && !!s.trim())
      .slice(0, MAX_SUGGESTIONS)
      .map((s) => ({ kind: 'search', title: s, sub: '', url: s }));
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
    if (inflight === controller) inflight = undefined;
  }
}
