import { clientIp, rateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { buildPayload, interpretStatus } from "@/lib/indexnow";

export async function POST(req: Request): Promise<Response> {
  const limit = await rateLimit("indexnow-submit", clientIp(req), 5, 60);
  if (!limit.ok) return rateLimitResponse(limit);

  let body: {
    host?: string;
    key?: string;
    urls?: string;
    keyLocation?: string;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return Response.json({ error: "bad_json" }, { status: 400 });
  }

  const result = buildPayload(
    body.host ?? "",
    body.key ?? "",
    body.urls ?? "",
    body.keyLocation
  );
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: 400 });
  }

  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify(result.payload),
      signal: AbortSignal.timeout(15000),
      cache: "no-store",
    });
    const text = await res.text();
    return Response.json(
      {
        status: res.status,
        interpretation: interpretStatus(res.status),
        responseBody: text.slice(0, 1000),
        submittedCount: result.payload.urlList.length,
        skipped: result.skipped,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return Response.json({ error: "endpoint_unreachable" }, { status: 502 });
  }
}
