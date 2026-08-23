import { describe, expect, it } from "vitest";
import {
  buildPayload,
  generateKeyHex,
  interpretStatus,
  isValidKey,
  keyFileUrl,
  normalizeHost,
} from "@/lib/indexnow";

describe("isValidKey", () => {
  it("accepts protocol-conformant keys", () => {
    expect(isValidKey("a".repeat(8))).toBe(true);
    expect(isValidKey("ABC-123-def-456")).toBe(true);
    expect(isValidKey("f".repeat(128))).toBe(true);
  });
  it("rejects invalid keys", () => {
    expect(isValidKey("short")).toBe(false);
    expect(isValidKey("has spaces here")).toBe(false);
    expect(isValidKey("x".repeat(129))).toBe(false);
  });
});

describe("generateKeyHex", () => {
  it("produces a valid hex key from random bytes", () => {
    const key = generateKeyHex(new Uint8Array([0, 15, 255, 16]));
    expect(key).toBe("000fff10");
    expect(isValidKey(generateKeyHex(new Uint8Array(16).fill(171)))).toBe(true);
  });
});

describe("normalizeHost / keyFileUrl", () => {
  it("normalizes host inputs", () => {
    expect(normalizeHost("Example.com")).toBe("example.com");
    expect(normalizeHost("https://example.com/path")).toBe("example.com");
    expect(normalizeHost("not a host")).toBeNull();
    expect(normalizeHost("nohost")).toBeNull();
  });
  it("builds the key file URL", () => {
    expect(keyFileUrl("example.com", "abcd1234")).toBe(
      "https://example.com/abcd1234.txt"
    );
  });
});

describe("buildPayload", () => {
  const KEY = "abcd1234efgh5678";

  it("builds a valid payload with relative and absolute URLs", () => {
    const r = buildPayload("example.com", KEY, "/page-1\nhttps://example.com/page-2\n");
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.payload.host).toBe("example.com");
      expect(r.payload.urlList).toEqual([
        "https://example.com/page-1",
        "https://example.com/page-2",
      ]);
    }
  });

  it("skips URLs on other hosts", () => {
    const r = buildPayload("example.com", KEY, "https://other.example.org/x\n/ok");
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.skipped).toEqual(["https://other.example.org/x"]);
      expect(r.payload.urlList).toHaveLength(1);
    }
  });

  it("dedupes and enforces the 100-URL cap", () => {
    const many = Array.from({ length: 101 }, (_, i) => `/p/${i}`).join("\n");
    expect(buildPayload("example.com", KEY, many)).toEqual({
      ok: false,
      error: "too_many",
    });
    const dupes = buildPayload("example.com", KEY, "/a\n/a\n/b");
    expect(dupes.ok && dupes.payload.urlList).toHaveLength(2);
  });

  it("validates host, key and url presence", () => {
    expect(buildPayload("", KEY, "/a")).toEqual({ ok: false, error: "bad_host" });
    expect(buildPayload("example.com", "bad key", "/a")).toEqual({
      ok: false,
      error: "bad_key",
    });
    expect(buildPayload("example.com", KEY, "")).toEqual({
      ok: false,
      error: "no_urls",
    });
  });
});

describe("interpretStatus", () => {
  it("treats 200 and 202 as accepted — nothing more", () => {
    expect(interpretStatus(200)).toEqual({ accepted: true, code: "accepted" });
    expect(interpretStatus(202)).toEqual({ accepted: true, code: "accepted" });
  });
  it("maps error statuses", () => {
    expect(interpretStatus(403).code).toBe("invalid_key");
    expect(interpretStatus(422).code).toBe("bad_request");
    expect(interpretStatus(429).code).toBe("rate_limited");
    expect(interpretStatus(500).code).toBe("error");
  });
});
