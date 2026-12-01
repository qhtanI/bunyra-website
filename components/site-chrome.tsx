"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { usePathname } from "next/navigation";
import { site } from "@/lib/content";
import { basePath } from "@/lib/paths";
import { whatsappUrl } from "@/lib/whatsapp";
import { WhatsAppIcon } from "./contact-form";

/** Bilingual typographic wordmark: بينرا with Bunyra set beside it. */
function Wordmark() {
  return (
    <a className="wordmark" href={`${basePath}/#top`} aria-label={`${site.brandAr} ${site.brand}`}>
      <span className="wordmark-ar" aria-hidden="true">{site.brandAr}</span>
      <span className="wordmark-en" lang="en" aria-hidden="true">{site.brand}</span>
    </a>
  );
}

/** Tracks which page section is currently being read, for the navigation's active state. */
function useActiveSection(enabled: boolean) {
  const [active, setActive] = useState("top");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    if (!enabled) return;
    const ids: string[] = site.navigation.map(({ id }) => id);
    let frame = 0;
    function measure() {
      frame = 0;
      const line = window.innerHeight * 0.38;
      let current = "top";
      for (const id of ids) {
        const element = document.getElementById(id);
        if (element && element.getBoundingClientRect().top <= line) current = id;
      }
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = ids[ids.length - 1];
      setActive(current);
      const probe = 30;
      const dark = Array.from(document.querySelectorAll("[data-header-theme='dark']")).some((element) => {
        const rect = element.getBoundingClientRect();
        return rect.top <= probe && rect.bottom >= probe;
      });
      setTheme(dark ? "dark" : "light");
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [enabled]);
  return { active, theme };
}

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const header = useRef<HTMLElement>(null);
  const nav = useRef<HTMLElement>(null);
  const local = pathname === "/";
  const { active, theme } = useActiveSection(local);

  useEffect(() => {
    const sync = () => setScrolled(window.scrollY > 8);
    sync();
    window.addEventListener("scroll", sync, { passive: true });
    return () => window.removeEventListener("scroll", sync);
  }, []);

  useEffect(() => {
    if (!open) return;
    nav.current?.querySelector("a")?.focus({ preventScroll: true });
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !header.current?.contains(event.target)) setOpen(false);
    }
    const viewport = window.matchMedia("(max-width: 900px)");
    const close = () => setOpen(false);
    document.addEventListener("pointerdown", dismiss);
    viewport.addEventListener("change", close);
    document.documentElement.dataset.menu = "open";
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      viewport.removeEventListener("change", close);
      delete document.documentElement.dataset.menu;
    };
  }, [open]);

  function select(id: string) {
    setOpen(false);
    if (open && local) document.getElementById(id)?.focus({ preventScroll: true });
  }

  const href = (id: string) => `${local ? "" : `${basePath}/`}#${id}`;

  return (
    <header ref={header} className="site-header" data-scrolled={scrolled || open || undefined} data-open={open || undefined} data-theme={theme} onBlur={(event) => {
      if (open && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }} onKeyDown={(event) => {
      if (event.key === "Escape" && open) {
        setOpen(false);
        toggle.current?.focus();
      }
    }}>
      <div className="shell header-inner">
        <Wordmark />
        <nav ref={nav} id="site-nav" className={open ? "site-nav is-open" : "site-nav"} aria-label={site.interface.primaryNav}>
          {site.navigation.map(({ label, id }, index) => (
            <a key={id} href={href(id)} onClick={() => select(id)} aria-current={local && active === id ? "location" : undefined} style={{ "--i": index } as CSSProperties}>
              {label}
            </a>
          ))}
          <a className="button button-primary mobile-cta" href={href("contact")} onClick={() => select("contact")}>{site.hero.primary}</a>
        </nav>
        <div className="header-actions">
          <a className="button button-primary button-small desktop-cta" href={href("contact")}>{site.hero.primary}</a>
          <a className="header-wa" href={whatsappUrl()} target="_blank" rel="noopener noreferrer" aria-label={`${site.whatsapp.label} (${site.interface.newTab})`}>
            <WhatsAppIcon size={20} />
          </a>
          <button ref={toggle} type="button" className="menu-toggle" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(!open)}>
            <span className="menu-label">{open ? site.interface.close : site.interface.menu}</span>
            <span className="menu-icon" aria-hidden="true"><i /><i /></span>
          </button>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="shell">
        <div className="footer-main">
          <div className="footer-brand">
            <p className="footer-name"><bdi lang="en">{site.brand}</bdi> — {site.brandAr}</p>
            <p>{site.descriptor}</p>
            <a className="footer-wa" href={whatsappUrl()} target="_blank" rel="noopener noreferrer" aria-label={`${site.whatsapp.label}: ${site.whatsapp.display} (${site.interface.newTab})`}>
              <WhatsAppIcon size={16} /><span dir="ltr" lang="en">{site.whatsapp.display}</span>
            </a>
          </div>
          <nav aria-label={site.interface.footerNav}>
            {site.navigation.map(({ id, label }) => <a key={id} href={`${basePath}/#${id}`}>{label}</a>)}
          </nav>
        </div>
        <div className="footer-meta">
          <span>© <bdi lang="en">{new Date().getFullYear()}</bdi> {site.brandAr} · {site.interface.copyright}</span>
          <a className="to-top" href="#top">
            {site.interface.top}
            <span className="to-top-icon" aria-hidden="true">
              <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M8 13V3M4 7l4-4 4 4" /></svg>
            </span>
          </a>
        </div>
      </div>
    </footer>
  );
}
