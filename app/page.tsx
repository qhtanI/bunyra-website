import type { CSSProperties } from "react";
import { ArrowIcon, ContactForm, ServiceInquiryLink, WhatsAppLink } from "@/components/contact-form";
import { ModuleField } from "@/components/module-field";
import { EditorialMotion } from "@/components/motion";
import { ServiceVisual } from "@/components/service-visuals";
import { inquiryEnabled } from "@/lib/inquiry-config";
import { disciplines, site } from "@/lib/content";

const pad = (value: number) => String(value).padStart(2, "0");
const vars = (values: Record<string, number>) => Object.fromEntries(Object.entries(values).map(([key, value]) => [`--${key}`, value])) as CSSProperties;

export default function Home() {
  const { hero, services, approach, why, contact } = site;

  return (
    <main id="main" tabIndex={-1}>
      <EditorialMotion />

      {/* 1 — What Bunyra does, and how to start */}
      <section className="hero" aria-labelledby="hero-title" data-progress="exit">
        <div className="shell hero-grid">
          <div className="hero-copy">
            <h1 id="hero-title" className="hero-title">
              {hero.titleLines.map((line, index) => (
                <span key={line} className="hero-line" style={vars({ i: index })}><span>{line}</span>{index < hero.titleLines.length - 1 ? " " : null}</span>
              ))}
            </h1>
            <p className="hero-description">{hero.description}</p>
            <div className="hero-actions">
              <a href="#contact" className="button button-primary">{hero.primary}<ArrowIcon /></a>
              <a href="#services" className="text-link">{hero.secondary}</a>
            </div>
          </div>
          <div className="hero-visual">
            <ModuleField />
          </div>
        </div>
      </section>

      {/* 2 — Find the right service */}
      <section id="services" className="section services" aria-labelledby="services-title" tabIndex={-1}>
        <header className="shell services-head" data-reveal>
          <h2 id="services-title">{services.title}</h2>
        </header>

        {/* 3 — What each service does for you */}
        {disciplines.map((discipline) => (
          <article key={discipline.id} id={`service-${discipline.id}`} className={`service service-${discipline.id}`} aria-labelledby={`service-${discipline.id}-title`}
            data-header-theme={discipline.id === "automation" ? "dark" : undefined} tabIndex={-1}>
            <div className="shell service-layout">
              <div className="service-copy" data-reveal>
                <h3 id={`service-${discipline.id}-title`}>{discipline.title}</h3>
                <p className="service-description">{discipline.description}</p>
                <ul className="service-items" aria-label={`${discipline.title}: ${site.interface.includes}`}>{discipline.items.map((item) => <li key={item}>{item}</li>)}</ul>
                <ServiceInquiryLink service={discipline.id} label={discipline.cta} />
              </div>
              <ServiceVisual kind={discipline.id} />
            </div>
          </article>
        ))}
      </section>

      {/* 4 — How the studio works */}
      <section id="approach" className="section approach" aria-labelledby="approach-title" tabIndex={-1}>
        <div className="shell">
          <header className="approach-head" data-reveal>
            <h2 id="approach-title">{approach.title}</h2>
            <p className="lede">{approach.description}</p>
          </header>
          <div className="approach-track" data-progress style={vars({ steps: approach.steps.length })}>
            <span className="approach-rail" aria-hidden="true"><i /></span>
            <ol className="approach-steps">
              {approach.steps.map((step, index) => (
                <li key={step.title} style={vars({ i: index })}>
                  <h3><span className="stage-number" lang="en" aria-hidden="true">{pad(index + 1)}</span>{step.title}</h3>
                  <p>{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* 5 — Reasons to trust the work */}
      <section id="why" className="section why" aria-labelledby="why-title" data-header-theme="dark" tabIndex={-1}>
        <div className="shell why-layout">
          <header className="why-head" data-reveal>
            <h2 id="why-title">{why.title}</h2>
            <p>{why.description}</p>
          </header>
          <ul className="reasons" data-reveal>
            {why.reasons.map((reason, index) => (
              <li key={reason.title} style={vars({ i: index })}>
                <h3>{reason.title}</h3>
                <p>{reason.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 6 — Start the conversation */}
      <section id="contact" className="section contact" aria-labelledby="contact-title" tabIndex={-1}>
        <div className="shell contact-layout">
          <header className="contact-intro" data-reveal>
            <h2 id="contact-title" tabIndex={-1}>{contact.title}</h2>
            <p className="lede">{contact.description}</p>
            <div className="contact-direct">
              <h3>{contact.direct.title}</h3>
              <p>{contact.direct.text}</p>
              <WhatsAppLink className="wa-link wa-link-strong">{contact.direct.action}</WhatsAppLink>
              <a className="contact-number" href={`https://wa.me/${site.whatsapp.number}`} target="_blank" rel="noopener noreferrer" dir="ltr" lang="en"
                aria-label={`${site.whatsapp.label}: ${site.whatsapp.display} (${site.interface.newTab})`}>{site.whatsapp.display}</a>
            </div>
          </header>
          <ContactForm enabled={inquiryEnabled()} />
        </div>
      </section>
    </main>
  );
}
