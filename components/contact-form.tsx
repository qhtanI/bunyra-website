"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { serviceOptions, site, type ServiceValue } from "@/lib/content";
import { limits, readInquiry, serviceSelectionEvent, validateInquiry, type InquiryErrors, type InquiryResponse } from "@/lib/inquiry";
import { inquiryApi } from "@/lib/paths";
import { inquiryMessage, whatsappUrl } from "@/lib/whatsapp";

const { contact } = site;
type Channel = "whatsapp" | "email";
type Status = "idle" | "pending" | "sent" | "opened" | "error";

export function ArrowIcon() {
  return (
    <svg className="arrow-icon" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" aria-hidden="true">
      <path d="M13 8H3.5M7.5 4 3.5 8l4 4" />
    </svg>
  );
}

export function WhatsAppIcon({ size = 18 }: { size?: number }) {
  return (
    <svg className="wa-icon" viewBox="0 0 16 16" width={size} height={size} aria-hidden="true">
      <path d="M8 1.4a6.6 6.6 0 0 0-5.7 9.9L1.4 14.6l3.4-.9A6.6 6.6 0 1 0 8 1.4Z" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      <path d="M5.9 5c.2-.3.4-.3.6-.3h.4c.1 0 .3 0 .4.3l.5 1.2c.1.2 0 .3 0 .4l-.4.5c-.1.1-.1.2 0 .4.4.7 1 1.3 1.7 1.7.1.1.3.1.4 0l.5-.5c.1-.1.3-.1.4 0l1.2.6c.2.1.3.2.3.3 0 .4-.1.9-.5 1.2-.4.3-1 .4-1.6.2-1.5-.5-3-1.9-3.5-3.4-.2-.6-.1-1.3.2-1.6Z" fill="currentColor" />
    </svg>
  );
}

/** A real click-to-chat link with the general greeting. Nothing is sent until the visitor presses send inside WhatsApp. */
export function WhatsAppLink({ className = "wa-link", children }: { className?: string; children: string }) {
  return (
    <a className={className} href={whatsappUrl()} target="_blank" rel="noopener noreferrer" aria-label={`${children} (${site.interface.newTab})`}>
      <WhatsAppIcon />
      <span>{children}</span>
    </a>
  );
}

/** Contextual service action: scrolls to the form and preselects the service there. */
export function ServiceInquiryLink({ service, label }: { service: ServiceValue; label: string }) {
  return (
    <a className="service-cta" href="#contact" onClick={() => {
      window.dispatchEvent(new CustomEvent<string>(serviceSelectionEvent, { detail: service }));
    }}>{label}<ArrowIcon /></a>
  );
}

export function ContactForm({ enabled: initiallyEnabled }: { enabled: boolean }) {
  const formRef = useRef<HTMLFormElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  // Static builds (GitHub Pages) have no inquiry API, so they always use WhatsApp.
  const [channel, setChannel] = useState<Channel>(initiallyEnabled && inquiryApi ? "email" : "whatsapp");
  const [service, setService] = useState<string>("unsure");
  const [errors, setErrors] = useState<InquiryErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [preparedUrl, setPreparedUrl] = useState("");
  const [highlight, setHighlight] = useState(0);

  // The server is the source of truth for whether website inquiries can be delivered by email.
  useEffect(() => {
    if (!inquiryApi) return;
    const controller = new AbortController();
    fetch(inquiryApi, { signal: controller.signal, cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { enabled?: boolean } | null) => { if (typeof body?.enabled === "boolean") setChannel(body.enabled ? "email" : "whatsapp"); })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    setReady(true);
    function selectService(event: Event) {
      const value = (event as CustomEvent<string>).detail;
      if (!serviceOptions.some((option) => option.value === value)) return;
      setService(value);
      setErrors((current) => ({ ...current, service: undefined }));
      setStatus((current) => (current === "sent" ? current : "idle"));
      setHighlight((n) => n + 1);
      document.getElementById("contact-title")?.focus({ preventScroll: true });
    }
    window.addEventListener(serviceSelectionEvent, selectService);
    return () => window.removeEventListener(serviceSelectionEvent, selectService);
  }, []);

  useEffect(() => {
    if (status === "sent" || status === "opened" || status === "error") resultRef.current?.focus();
  }, [status]);

  function focusFirst(result: InquiryErrors) {
    const first = Object.keys(result)[0];
    if (first) requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus());
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "pending") return;
    const form = event.currentTarget;
    const inquiry = readInquiry(form);
    const result = validateInquiry(inquiry, { requireEmail: channel === "email" });
    setErrors(result);
    if (Object.keys(result).length) {
      setStatus("idle");
      focusFirst(result);
      return;
    }

    if (channel === "whatsapp") {
      // Open WhatsApp with the prepared message; the visitor reviews it and decides whether to send.
      const url = whatsappUrl(inquiryMessage(inquiry));
      setPreparedUrl(url);
      // (window.open with "noopener" always returns null, so clear the opener manually instead.)
      const opened = window.open(url, "_blank");
      if (opened) opened.opener = null;
      else window.location.href = url;
      setStatus("opened");
      return;
    }

    setStatus("pending");
    try {
      const honeypot = (form.elements.namedItem("website") as HTMLInputElement | null)?.value ?? "";
      const response = await fetch(inquiryApi, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...inquiry, website: honeypot }),
      });
      const body = (await response.json().catch(() => null)) as InquiryResponse | null;
      if (response.ok && body?.ok) return setStatus("sent");
      if (body && !body.ok && body.code === "invalid") {
        setErrors(body.errors);
        setStatus("idle");
        return focusFirst(body.errors);
      }
      if (body && !body.ok && body.code === "unavailable") setChannel("whatsapp");
      setStatus("error");
    } catch {
      setStatus("error");
    }
  }

  function reset() {
    formRef.current?.reset();
    setService("unsure");
    setErrors({});
    setStatus("idle");
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>("input")?.focus());
  }

  const clear = (key: keyof InquiryErrors) => setErrors((current) => (current[key] ? { ...current, [key]: undefined } : current));
  const hasErrors = Object.values(errors).some(Boolean);

  function field(key: "name" | "email" | "company" | "details", control: ReactNode, wide = false) {
    const errorKey = key as keyof InquiryErrors;
    return (
      <div className={wide ? "form-field form-wide" : "form-field"} data-invalid={errors[errorKey] || undefined}>
        <label htmlFor={`inquiry-${key}`}>{contact.fields[key]}{key === "company" && <small>{contact.optional}</small>}</label>
        {control}
        {errors[errorKey] && <p className="field-error" id={`error-${key}`}>{contact.errors[errorKey]}</p>}
      </div>
    );
  }

  function attributes(key: keyof InquiryErrors) {
    return {
      id: `inquiry-${key}`, name: key, required: true, maxLength: limits[key],
      "aria-invalid": errors[key] ? true : undefined,
      "aria-describedby": errors[key] ? `error-${key}` : undefined,
      onChange: () => clear(key),
    };
  }

  if (status === "sent") {
    return (
      <div className="contact-form form-done" ref={resultRef} tabIndex={-1} role="status">
        <h3>{contact.email.success.title}</h3>
        <p>{contact.email.success.text}</p>
        <button type="button" className="text-link" onClick={reset}>{contact.email.another}</button>
      </div>
    );
  }

  const viaWhatsApp = channel === "whatsapp";

  return (
    <form ref={formRef} className="contact-form" noValidate onSubmit={handleSubmit} aria-busy={status === "pending"} data-channel={channel}>
      <fieldset className="form-grid" disabled={!ready || status === "pending"}>
        {field("name", <input {...attributes("name")} autoComplete="name" autoCapitalize="words" enterKeyHint="next" dir="auto" />)}
        {!viaWhatsApp && field("email", <input {...attributes("email")} type="email" inputMode="email" autoComplete="email" enterKeyHint="next" dir="ltr" />)}
        {field("company", <input id="inquiry-company" name="company" autoComplete="organization" enterKeyHint="next" maxLength={limits.company} dir="auto" />, !viaWhatsApp)}

        <fieldset className="form-field form-wide choice-group" data-invalid={errors.service || undefined}>
          <legend id="legend-service">{contact.fields.service}</legend>
          <div className="choices" key={highlight} data-highlight={highlight > 0 || undefined} role="radiogroup" aria-labelledby="legend-service"
            aria-required="true" aria-invalid={errors.service ? true : undefined} aria-describedby={errors.service ? "error-service" : undefined}>
            {serviceOptions.map(({ value, label }) => (
              <label key={value} className={value === "unsure" ? "choice choice-unsure" : "choice"}>
                <input type="radio" name="service" value={value} required checked={service === value}
                  onChange={() => { setService(value); clear("service"); }} />
                <span>{label}</span>
              </label>
            ))}
          </div>
          {errors.service && <p className="field-error" id="error-service">{contact.errors.service}</p>}
        </fieldset>

        {field("details", <textarea {...attributes("details")} rows={4} dir="auto" placeholder={contact.placeholders.details} />, true)}

        {!viaWhatsApp && (
          <div className="form-trap" aria-hidden="true">
            <label htmlFor="inquiry-website">Website</label>
            <input id="inquiry-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
          </div>
        )}

        <div className="form-actions form-wide">
          {viaWhatsApp ? (
            <>
              <button className="button button-primary submit-button" type="submit"><WhatsAppIcon />{contact.whatsapp.submit}</button>
              <p className="form-note">{contact.whatsapp.note}</p>
            </>
          ) : (
            <>
              <button className="button button-primary submit-button" type="submit" data-pending={status === "pending" || undefined}>
                <span>{status === "pending" ? contact.email.pending : contact.email.submit}</span>
                {status === "pending" ? <span className="spinner" aria-hidden="true" /> : <ArrowIcon />}
              </button>
              <WhatsAppLink>{contact.email.alternative}</WhatsAppLink>
            </>
          )}
        </div>
      </fieldset>

      <div className="form-feedback" aria-live="polite">
        {hasErrors && status === "idle" && <p className="form-summary">{contact.summaryError}</p>}
      </div>
      {status === "opened" && (
        <div className="form-result" ref={resultRef} tabIndex={-1} role="status">
          <strong>{contact.whatsapp.opened.title}</strong>
          <p>{contact.whatsapp.opened.text} <a href={preparedUrl} target="_blank" rel="noopener noreferrer">{contact.whatsapp.opened.retry}</a></p>
        </div>
      )}
      {status === "error" && (
        <div className="form-result is-failure" ref={resultRef} tabIndex={-1} role="alert">
          <strong>{contact.email.error.title}</strong>
          <p>{contact.email.error.text}</p>
        </div>
      )}
    </form>
  );
}
