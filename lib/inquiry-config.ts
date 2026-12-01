/**
 * Inquiries are delivered to an HTTPS endpoint you control (a CRM, automation or email webhook).
 * Set INQUIRY_WEBHOOK_URL in the deployment environment to enable delivery.
 * Without it the form still validates, but the server answers "unavailable" and nothing is sent.
 */
export function inquiryEndpoint(): string | null {
  const value = process.env.INQUIRY_WEBHOOK_URL?.trim();
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.hostname === "localhost" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function inquiryEnabled() {
  return inquiryEndpoint() !== null;
}
