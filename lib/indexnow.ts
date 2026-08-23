// IndexNow protocol helpers. Pure functions — fully unit-testable.

export const MAX_BATCH_URLS = 100;

/** Valid IndexNow key: 8-128 chars of a-zA-Z0-9 and dashes. */
export function isValidKey(key: string): boolean {
  return /^[a-zA-Z0-9-]{8,128}$/.test(key);
}

export function generateKeyHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function normalizeHost(input: string): string | null {
  let raw = input.trim().toLowerCase();
  if (raw.length === 0) return null;
  if (!/^https?:\/\//i.test(raw)) raw = `https://${raw}`;
  try {
    const u = new URL(raw);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (!u.hostname.includes(".")) return null;
    return u.hostname;
  } catch {
    return null;
  }
}

export function keyFileUrl(host: string, key: string): string {
  return `https://${host}/${key}.txt`;
}

export type SubmissionPayload = {
  host: string;
  key: string;
  keyLocation?: string;
  urlList: string[];
};

export type PayloadResult =
  | { ok: true; payload: SubmissionPayload; skipped: string[] }
  | { ok: false; error: "bad_host" | "bad_key" | "no_urls" | "too_many" };

export function buildPayload(
  hostInput: string,
  key: string,
  urlsText: string,
  keyLocation?: string
): PayloadResult {
  const maybeHost = normalizeHost(hostInput);
  if (maybeHost === null) return { ok: false, error: "bad_host" };
  const host: string = maybeHost;
  if (!isValidKey(key.trim())) return { ok: false, error: "bad_key" };

  const skipped: string[] = [];
  const urls: string[] = [];
  const seen = new Set<string>();
  for (const rawLine of urlsText.split(/\r?\n/)) {
    const line: string = rawLine.trim();
    if (line.length === 0) continue;
    const candidate: string = /^https?:\/\//i.test(line)
      ? line
      : `https://${host}${line.startsWith("/") ? "" : "/"}${line}`;
    try {
      const u: URL = new URL(candidate);
      if (u.hostname.toLowerCase() !== host) {
        skipped.push(line);
        continue;
      }
      const norm = u.toString();
      if (!seen.has(norm)) {
        seen.add(norm);
        urls.push(norm);
      }
    } catch {
      skipped.push(line);
    }
  }
  if (urls.length === 0) return { ok: false, error: "no_urls" };
  if (urls.length > MAX_BATCH_URLS) return { ok: false, error: "too_many" };

  const payload: SubmissionPayload = {
    host,
    key: key.trim(),
    urlList: urls,
  };
  const loc = keyLocation?.trim();
  if (loc && /^https?:\/\//i.test(loc)) payload.keyLocation = loc;
  return { ok: true, payload, skipped };
}

/** Interpret the IndexNow endpoint's HTTP status. */
export function interpretStatus(status: number): {
  accepted: boolean;
  code:
    | "accepted"
    | "bad_request"
    | "invalid_key"
    | "rate_limited"
    | "error";
} {
  if (status === 200 || status === 202) return { accepted: true, code: "accepted" };
  if (status === 400) return { accepted: false, code: "bad_request" };
  if (status === 403) return { accepted: false, code: "invalid_key" };
  if (status === 422) return { accepted: false, code: "bad_request" };
  if (status === 429) return { accepted: false, code: "rate_limited" };
  return { accepted: false, code: "error" };
}
