import { NextResponse } from "next/server";
import { inquiryEndpoint } from "@/lib/inquiry-config";
import { normaliseInquiry, validateInquiry, type InquiryResponse } from "@/lib/inquiry";

const reply = (body: InquiryResponse, status: number) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Lets the form show whether website inquiries are currently delivered. */
export function GET() {
  return NextResponse.json({ enabled: inquiryEndpoint() !== null }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.includes("application/json")) return reply({ ok: false, code: "bad-request" }, 415);
  if (Number(request.headers.get("content-length") ?? 0) > 16_000) return reply({ ok: false, code: "bad-request" }, 413);

  let body: Record<string, unknown>;
  try {
    const parsed = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("invalid body");
    body = parsed as Record<string, unknown>;
  } catch {
    return reply({ ok: false, code: "bad-request" }, 400);
  }

  // Honeypot: real visitors never see or fill this field. Answer quietly without forwarding.
  if (typeof body.website === "string" && body.website.trim()) return reply({ ok: true }, 200);

  const inquiry = normaliseInquiry(body);
  // Delivered inquiries are answered by email, so a valid reply address is required here.
  const errors = validateInquiry(inquiry, { requireEmail: true });
  if (Object.keys(errors).length) return reply({ ok: false, code: "invalid", errors }, 422);

  const endpoint = inquiryEndpoint();
  if (!endpoint) return reply({ ok: false, code: "unavailable" }, 503);

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...inquiry, receivedAt: new Date().toISOString(), source: "website" }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return reply({ ok: false, code: "failed" }, 502);
  } catch {
    return reply({ ok: false, code: "failed" }, 502);
  }
  return reply({ ok: true }, 200);
}
