"use client";

import { useCallback, useState } from "react";
import { useI18n } from "@/components/site-chrome";
import { generateKeyHex, isValidKey, keyFileUrl, normalizeHost } from "@/lib/indexnow";
import type { DictKey } from "@/lib/dict";

function interpolate(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (_, k: string) =>
    values[k] !== undefined ? String(values[k]) : `{${k}}`
  );
}

type VerifyState =
  | { kind: "idle" }
  | { kind: "ok" }
  | { kind: "mismatch"; status: number }
  | { kind: "missing"; status: number | null };

type SubmitState =
  | { kind: "idle" }
  | {
      kind: "done";
      status: number;
      code: string;
      count: number;
      skipped: string[];
      responseBody: string;
    };

export default function Tool() {
  const { t } = useI18n();
  const [key, setKey] = useState("");
  const [host, setHost] = useState("");
  const [urls, setUrls] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [verifyState, setVerifyState] = useState<VerifyState>({ kind: "idle" });
  const [submitting, setSubmitting] = useState(false);
  const [submitState, setSubmitState] = useState<SubmitState>({ kind: "idle" });

  const generate = useCallback(() => {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    setKey(generateKeyHex(bytes));
    setVerifyState({ kind: "idle" });
  }, []);

  const copyKey = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(key);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  }, [key]);

  const downloadKeyFile = useCallback(() => {
    const blob = new Blob([key], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${key}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }, [key]);

  const verify = useCallback(async () => {
    setError(null);
    if (normalizeHost(host) === null) {
      setError(t("errBadHost"));
      return;
    }
    if (!isValidKey(key)) {
      setError(t("errBadKey"));
      return;
    }
    setVerifying(true);
    setVerifyState({ kind: "idle" });
    try {
      const res = await fetch(
        `/api/verify?host=${encodeURIComponent(host)}&key=${encodeURIComponent(key)}`,
        { signal: AbortSignal.timeout(30000), cache: "no-store" }
      );
      if (res.status === 429) {
        setError(t("errRateLimited"));
        return;
      }
      const json = (await res.json()) as {
        status?: number | null;
        matches?: boolean;
        error?: string;
      };
      if (!res.ok) {
        setError(t("errNetwork"));
        return;
      }
      if (json.matches) setVerifyState({ kind: "ok" });
      else if (json.status === 200)
        setVerifyState({ kind: "mismatch", status: 200 });
      else setVerifyState({ kind: "missing", status: json.status ?? null });
    } catch {
      setError(t("errNetwork"));
    } finally {
      setVerifying(false);
    }
  }, [host, key, t]);

  const submit = useCallback(async () => {
    setError(null);
    setSubmitting(true);
    setSubmitState({ kind: "idle" });
    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ host, key, urls }),
        signal: AbortSignal.timeout(30000),
      });
      if (res.status === 429) {
        setError(t("errRateLimited"));
        return;
      }
      const json = (await res.json()) as {
        status?: number;
        interpretation?: { code: string };
        submittedCount?: number;
        skipped?: string[];
        responseBody?: string;
        error?: string;
      };
      if (res.status === 400) {
        const map: Record<string, DictKey> = {
          bad_host: "errBadHost",
          bad_key: "errBadKey",
          no_urls: "errNoUrls",
          too_many: "errTooMany",
        };
        setError(t(map[json.error ?? ""] ?? "errNetwork"));
        return;
      }
      if (!res.ok || json.status === undefined) {
        setError(t("errNetwork"));
        return;
      }
      setSubmitState({
        kind: "done",
        status: json.status,
        code: json.interpretation?.code ?? "error",
        count: json.submittedCount ?? 0,
        skipped: json.skipped ?? [],
        responseBody: json.responseBody ?? "",
      });
    } catch {
      setError(t("errNetwork"));
    } finally {
      setSubmitting(false);
    }
  }, [host, key, urls, t]);

  const inputCls =
    "h-10 w-full rounded-lg border border-border bg-card px-3 font-mono text-[13px] text-foreground outline-none transition-colors focus:border-muted";

  const resultKey: Record<string, DictKey> = {
    accepted: "resultAccepted",
    bad_request: "resultBadRequest",
    invalid_key: "resultInvalidKey",
    rate_limited: "resultRateLimited",
    error: "resultError",
  };

  return (
    <div className="w-full rounded-2xl border border-border bg-card p-[18px] sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
      {error ? (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-[13px] text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
          {error}
        </p>
      ) : null}

      {/* Step 1: key */}
      <div className="rounded-lg border border-border p-3">
        <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted">
          {t("step1Title")}
        </h3>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            value={key}
            onChange={(e) => {
              setKey(e.target.value);
              setVerifyState({ kind: "idle" });
            }}
            placeholder="a1b2c3d4…"
            aria-label={t("keyLabel")}
            className={`${inputCls} flex-1`}
            spellCheck={false}
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={generate}
              className="h-10 rounded-lg bg-foreground px-4 text-sm font-medium text-background transition-opacity hover:opacity-90"
            >
              {t("generateKey")}
            </button>
            {key && isValidKey(key) ? (
              <>
                <button
                  type="button"
                  onClick={() => void copyKey()}
                  className="h-10 rounded-lg border border-border bg-card px-3 text-[13px] font-medium text-secondary transition-colors hover:bg-hover hover:text-foreground"
                >
                  {copied ? t("copied") : t("copy")}
                </button>
                <button
                  type="button"
                  onClick={downloadKeyFile}
                  className="h-10 rounded-lg border border-border bg-card px-3 text-[13px] font-medium text-secondary transition-colors hover:bg-hover hover:text-foreground"
                >
                  {t("download")}
                </button>
              </>
            ) : null}
          </div>
        </div>
      </div>

      {/* Step 2: install + verify */}
      <div className="mt-3 rounded-lg border border-border p-3">
        <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted">
          {t("step2Title")}
        </h3>
        {key && isValidKey(key) ? (
          <>
            <p className="mt-2 text-[12px] leading-relaxed text-secondary">
              {interpolate(t("installInstructions"), { key })}
            </p>
            <code className="mt-1.5 block break-all rounded-md bg-hover px-2.5 py-1.5 font-mono text-[12px] text-foreground">
              {normalizeHost(host)
                ? keyFileUrl(normalizeHost(host)!, key)
                : `https://example.com/${key}.txt`}
            </code>
          </>
        ) : null}
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <div className="flex-1">
            <label className="text-[11px] text-muted">{t("hostLabel")}</label>
            <input
              value={host}
              onChange={(e) => setHost(e.target.value)}
              placeholder={t("hostPlaceholder")}
              className={`${inputCls} mt-1`}
              spellCheck={false}
              inputMode="url"
            />
          </div>
          <div className="flex items-end">
            <button
              type="button"
              onClick={() => void verify()}
              disabled={verifying || host.trim().length === 0 || !isValidKey(key)}
              className="h-10 w-full rounded-lg border border-border bg-card px-4 text-sm font-medium text-secondary transition-colors hover:bg-hover hover:text-foreground disabled:opacity-50 sm:w-auto"
            >
              {verifying ? t("verifying") : t("verify")}
            </button>
          </div>
        </div>
        {verifyState.kind !== "idle" ? (
          <p
            className={`mt-2 rounded-md border px-2.5 py-1.5 text-[12px] ${
              verifyState.kind === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
                : "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300"
            }`}
          >
            {verifyState.kind === "ok"
              ? t("verifyOk")
              : verifyState.kind === "mismatch"
                ? interpolate(t("verifyMismatch"), { status: verifyState.status })
                : verifyState.status === null
                  ? t("verifyUnreachable")
                  : interpolate(t("verifyMissing"), {
                      status: verifyState.status,
                    })}
          </p>
        ) : null}
      </div>

      {/* Step 3: submit */}
      <div className="mt-3 rounded-lg border border-border p-3">
        <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted">
          {t("step3Title")}
        </h3>
        <label className="mt-2 block text-[11px] text-muted">
          {t("urlsLabel")}
        </label>
        <textarea
          value={urls}
          onChange={(e) => setUrls(e.target.value)}
          rows={5}
          placeholder={t("urlsPlaceholder")}
          className="mt-1 w-full resize-y rounded-lg border border-border bg-card px-2.5 py-2 font-mono text-[12px] text-foreground outline-none transition-colors focus:border-muted"
          spellCheck={false}
        />
        <button
          type="button"
          onClick={() => void submit()}
          disabled={
            submitting ||
            urls.trim().length === 0 ||
            host.trim().length === 0 ||
            !isValidKey(key)
          }
          className="mt-2 h-10 rounded-lg bg-foreground px-5 text-sm font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {submitting ? t("submitting") : t("submit")}
        </button>

        {submitState.kind === "done" ? (
          <div className="mt-3 space-y-2">
            <p
              className={`rounded-md border px-2.5 py-1.5 text-[12px] ${
                submitState.code === "accepted"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300"
                  : "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
              }`}
            >
              {interpolate(t(resultKey[submitState.code] ?? "resultError"), {
                status: submitState.status,
                count: submitState.count,
              })}
            </p>
            {submitState.skipped.length > 0 ? (
              <p className="rounded-md border border-border bg-hover px-2.5 py-1.5 text-[12px] text-secondary">
                {interpolate(t("skippedNote"), {
                  list: submitState.skipped.join(", "),
                })}
              </p>
            ) : null}
            {submitState.responseBody.trim().length > 0 ? (
              <details className="rounded-md border border-border px-2.5 py-1.5">
                <summary className="cursor-pointer text-[11px] uppercase tracking-wide text-muted [&::-webkit-details-marker]:hidden">
                  {t("responseLabel")}
                </summary>
                <pre className="mt-1 overflow-x-auto font-mono text-[11px] text-secondary">
                  {submitState.responseBody}
                </pre>
              </details>
            ) : null}
          </div>
        ) : null}
      </div>

      <p className="mt-4 text-[12px] leading-relaxed text-muted">
        {t("honestyNote")}
      </p>
    </div>
  );
}
