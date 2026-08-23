import { readBodyLimited, safeFetch, SafeFetchError } from "@/lib/safe-fetch";
import { clientIp, rateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { isValidKey, keyFileUrl, normalizeHost } from "@/lib/indexnow";

export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const hostInput = url.searchParams.get("host") ?? "";
  const key = url.searchParams.get("key") ?? "";

  const limit = await rateLimit("indexnow-verify", clientIp(req), 10, 60);
  if (!limit.ok) return rateLimitResponse(limit);

  const host = normalizeHost(hostInput);
  if (host === null) {
    return Response.json({ error: "bad_host" }, { status: 400 });
  }
  if (!isValidKey(key)) {
    return Response.json({ error: "bad_key" }, { status: 400 });
  }

  try {
    const { response } = await safeFetch(keyFileUrl(host, key), {
      maxRedirects: 3,
      timeoutMs: 8000,
    });
    const { text } = await readBodyLimited(response, 4096);
    const matches =
      response.status === 200 && text.trim() === key.trim();
    return Response.json(
      {
        status: response.status,
        matches,
        keyFileUrl: keyFileUrl(host, key),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (err) {
    if (err instanceof SafeFetchError) {
      return Response.json({ error: err.code }, { status: 400 });
    }
    return Response.json(
      { status: null, matches: false, keyFileUrl: keyFileUrl(host, key) },
      { headers: { "Cache-Control": "no-store" } }
    );
  }
}
