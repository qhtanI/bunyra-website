import { serviceOptions, site } from "./content";

/** Official click-to-chat URL (https://wa.me/<number>?text=<encoded message>). */
export function whatsappUrl(message: string = site.whatsapp.greeting) {
  return `https://wa.me/${site.whatsapp.number}?text=${encodeURIComponent(message)}`;
}

/** Structured message prepared from the inquiry form. The optional company line is left out when empty. */
export function inquiryMessage(inquiry: { name: string; company: string; service: string; details: string }) {
  const service = serviceOptions.find((option) => option.value === inquiry.service)?.label ?? serviceOptions[serviceOptions.length - 1].label;
  const lines = [`مرحبًا ${site.brandAr}، أرغب في مناقشة مشروع.`, "", `الاسم: ${inquiry.name}`];
  if (inquiry.company) lines.push(`الشركة: ${inquiry.company}`);
  lines.push(`الخدمة المطلوبة: ${service}`, `تفاصيل المشروع: ${inquiry.details}`);
  return lines.join("\n");
}
