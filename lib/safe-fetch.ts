// SSRF-safe remote fetch used by every WaweUp server tool that accepts a URL.
//
// Guarantees:
// - only http:/https: URLs
// - hostname must not be localhost / internal-style names
// - IP-literal hosts must be public (IPv4 + IPv6)
// - hostnames are resolved via DNS-over-HTTPS and every answer must be public
// - redirects are followed manually (max N) and every hop is re-validated
// - hard timeout per request, hard response body limit

export class SafeFetchError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

const ALLOWED_PORTS = new Set(["", "80", "443", "8080", "8443"]);

const BLOCKED_HOST_SUFFIXES = [
  "localhost",
  "local",
  "localdomain",
  "internal",
  "intranet",
  "home",
  "lan",
  "corp",
  "test",
  "invalid",
];

export function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split(".").map((p) => Number(p));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true; // malformed → treat as unsafe
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a === 169 && b === 254) return true; // link-local + cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 0) return true; // 192.0.0.0/24 + 192.0.2.0/24
  if (a === 192 && b === 168) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a === 198 && b === 51) return true; // 198.51.100.0/24 docs
  if (a === 203 && b === 0) return true; // 203.0.113.0/24 docs
  if (a >= 224) return true; // multicast + reserved + broadcast
  return false;
}

export function isPrivateIpv6(ip: string): boolean {
  const lower = ip.toLowerCase().replace(/^\[|\]$/g, "");
  if (lower === "::" || lower === "::1") return true;
  if (lower.startsWith("fe8") || lower.startsWith("fe9") || lower.startsWith("fea") || lower.startsWith("feb")) {
    return true; // link-local fe80::/10
  }
  if (lower.startsWith("fc") || lower.startsWith("fd")) return true; // ULA fc00::/7
  if (lower.startsWith("::ffff:")) {
    // IPv4-mapped
    const v4 = lower.slice("::ffff:".length);
    if (v4.includes(".")) return isPrivateIpv4(v4);
    return true;
  }
  if (lower.startsWith("2001:db8")) return true; // docs
  if (lower.startsWith("64:ff9b")) return true; // NAT64 — could map to private
  return false;
}

export function isPublicIp(ip: string): boolean {
  if (ip.includes(":")) return !isPrivateIpv6(ip);
  return !isPrivateIpv4(ip);
}

function isIpLiteral(hostname: string): boolean {
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) return true;
  if (hostname.startsWith("[") || hostname.includes(":")) return true;
  return false;
}

export function assertSafeUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new SafeFetchError("invalid_url", "The URL could not be parsed.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new SafeFetchError(
      "bad_protocol",
      "Only http: and https: URLs are supported."
    );
  }
  if (!ALLOWED_PORTS.has(url.port)) {
    throw new SafeFetchError("bad_port", "This port is not allowed.");
  }
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (host.length === 0) {
    throw new SafeFetchError("invalid_url", "The URL has no hostname.");
  }
  if (isIpLiteral(host)) {
    const bare = host.replace(/^\[|\]$/g, "");
    if (!isPublicIp(bare)) {
      throw new SafeFetchError(
        "private_ip",
        "This address points to a private or reserved network."
      );
    }
    return url;
  }
  const labels = host.split(".");
  const tld = labels[labels.length - 1];
  if (labels.length === 1 || BLOCKED_HOST_SUFFIXES.includes(tld)) {
    throw new SafeFetchError(
      "blocked_host",
      "Internal hostnames are not allowed."
    );
  }
  return url;
}

type DohAnswer = { type: number; data: string };

async function dohQuery(hostname: string, type: "A" | "AAAA"): Promise<DohAnswer[]> {
  const res = await fetch(
    `https://dns.google/resolve?name=${encodeURIComponent(hostname)}&type=${type}`,
    {
      headers: { Accept: "application/dns-json" },
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    }
  );
  if (!res.ok) return [];
  const json = (await res.json()) as { Answer?: DohAnswer[] };
  return json.Answer ?? [];
}

/** Resolve a hostname via DNS-over-HTTPS and require at least one public IP with no private answers. */
export async function assertResolvesPublic(hostname: string): Promise<string[]> {
  if (isIpLiteral(hostname)) {
    const bare = hostname.replace(/^\[|\]$/g, "");
    if (!isPublicIp(bare)) {
      throw new SafeFetchError("private_ip", "Private or reserved IP address.");
    }
    return [bare];
  }
  const [a, aaaa] = await Promise.all([
    dohQuery(hostname, "A"),
    dohQuery(hostname, "AAAA"),
  ]);
  const ips = [...a, ...aaaa]
    .filter((ans) => ans.type === 1 || ans.type === 28)
    .map((ans) => ans.data);
  if (ips.length === 0) {
    throw new SafeFetchError("dns_error", "The hostname could not be resolved.");
  }
  for (const ip of ips) {
    if (!isPublicIp(ip)) {
      throw new SafeFetchError(
        "private_ip",
        "The hostname resolves to a private or reserved network."
      );
    }
  }
  return ips;
}

export type FetchHop = {
  url: string;
  status: number;
  location: string | null;
  durationMs: number;
};

export type SafeFetchOptions = {
  method?: string;
  headers?: Record<string, string>;
  maxRedirects?: number;
  timeoutMs?: number;
  followRedirects?: boolean;
};

export type SafeFetchResult = {
  response: Response;
  finalUrl: string;
  hops: FetchHop[];
};

const DEFAULT_HEADERS: Record<string, string> = {
  "User-Agent":
    "Mozilla/5.0 (compatible; WaweUpBot/1.0; +https://waweup.com)",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "Accept-Language": "en",
};

export async function safeFetch(
  rawUrl: string,
  options: SafeFetchOptions = {}
): Promise<SafeFetchResult> {
  const {
    method = "GET",
    headers = {},
    maxRedirects = 5,
    timeoutMs = 10000,
    followRedirects = true,
  } = options;

  const hops: FetchHop[] = [];
  let current = assertSafeUrl(rawUrl);

  for (let i = 0; i <= maxRedirects; i++) {
    await assertResolvesPublic(current.hostname);
    const started = Date.now();
    let response: Response;
    try {
      response = await fetch(current.toString(), {
        method,
        headers: { ...DEFAULT_HEADERS, ...headers },
        redirect: "manual",
        signal: AbortSignal.timeout(timeoutMs),
        cache: "no-store",
      });
    } catch (err) {
      if (err instanceof Error && err.name === "TimeoutError") {
        throw new SafeFetchError("timeout", "The request timed out.");
      }
      throw new SafeFetchError("fetch_failed", "The request failed.");
    }
    const durationMs = Date.now() - started;
    const location = response.headers.get("location");
    hops.push({
      url: current.toString(),
      status: response.status,
      location,
      durationMs,
    });

    const isRedirect =
      response.status >= 300 && response.status < 400 && location !== null;
    if (!isRedirect || !followRedirects) {
      return { response, finalUrl: current.toString(), hops };
    }

    // Drain the redirect body so the socket can be reused.
    try {
      await response.body?.cancel();
    } catch {
      // ignore
    }

    let next: URL;
    try {
      next = new URL(location, current);
    } catch {
      throw new SafeFetchError("bad_redirect", "Invalid redirect location.");
    }
    current = assertSafeUrl(next.toString());
  }

  throw new SafeFetchError(
    "too_many_redirects",
    `More than ${maxRedirects} redirects.`
  );
}

/** Read a response body as text, hard-capped at maxBytes. */
export async function readBodyLimited(
  response: Response,
  maxBytes: number
): Promise<{ text: string; truncated: boolean; bytes: number }> {
  const reader = response.body?.getReader();
  if (!reader) return { text: "", truncated: false, bytes: 0 };
  const chunks: Uint8Array[] = [];
  let received = 0;
  let truncated = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      received += value.byteLength;
      if (received > maxBytes) {
        const keep = value.byteLength - (received - maxBytes);
        if (keep > 0) chunks.push(value.subarray(0, keep));
        truncated = true;
        try {
          await reader.cancel();
        } catch {
          // ignore
        }
        break;
      }
      chunks.push(value);
    }
  }
  const merged = new Uint8Array(Math.min(received, maxBytes));
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return {
    text: new TextDecoder("utf-8", { fatal: false }).decode(merged),
    truncated,
    bytes: received,
  };
}
