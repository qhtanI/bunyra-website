import { serviceOptions } from "./content";

export const serviceSelectionEvent = "bunyra:service-selection";

export type Inquiry = {
  name: string;
  email: string;
  company: string;
  service: string;
  details: string;
};

export type InquiryField = "name" | "email" | "service" | "details";
export type InquiryErrors = Partial<Record<InquiryField, true>>;

/** Maximum lengths, enforced in the browser (maxLength) and again on the server. */
export const limits: Record<keyof Inquiry, number> = { name: 120, email: 254, company: 160, service: 40, details: 3000 };

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Builds a clean inquiry from untrusted input (form data or a JSON body); unknown keys are dropped. */
export function normaliseInquiry(source: Record<string, unknown>): Inquiry {
  const value = (key: keyof Inquiry) => String(source[key] ?? "").trim().slice(0, limits[key]);
  return { name: value("name"), email: value("email"), company: value("company"), service: value("service"), details: value("details") };
}

export function readInquiry(form: HTMLFormElement): Inquiry {
  return normaliseInquiry(Object.fromEntries(new FormData(form)));
}

/** `requireEmail` is true when the inquiry is delivered by email (a reply address is needed); WhatsApp needs none. */
export function validateInquiry(inquiry: Inquiry, { requireEmail }: { requireEmail: boolean }): InquiryErrors {
  const errors: InquiryErrors = {};
  if (!inquiry.name) errors.name = true;
  if (requireEmail ? !emailPattern.test(inquiry.email) : inquiry.email && !emailPattern.test(inquiry.email)) errors.email = true;
  if (!serviceOptions.some(({ value }) => value === inquiry.service)) errors.service = true;
  if (!inquiry.details) errors.details = true;
  return errors;
}

/** Response contract between the inquiry form and `/api/inquiry`. */
export type InquiryResponse =
  | { ok: true }
  | { ok: false; code: "invalid"; errors: InquiryErrors }
  | { ok: false; code: "unavailable" | "failed" | "bad-request" };
