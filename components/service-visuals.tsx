"use client";

import { useEffect, useRef, useState } from "react";
import { showcases, site, type Discipline } from "@/lib/content";
import { GeometryModel } from "./geometry-model";
import { useInView, useReducedMotion } from "./motion";

type Timer = ReturnType<typeof setTimeout>;

/** Runs a list of timed steps once; returns a cancel function. */
function runSequence(steps: Array<[number, () => void]>) {
  const timers: Timer[] = steps.map(([delay, action]) => setTimeout(action, delay));
  return () => timers.forEach(clearTimeout);
}

const viewports = showcases.digital.viewports;
type Viewport = (typeof viewports)[number]["id"];

/* Digital products — one interface that reorganises itself for each screen. Choosing a screen
   size and choosing an option inside the interface both genuinely work. */
function DigitalVisual() {
  const copy = showcases.digital;
  const stage = useRef<HTMLDivElement>(null);
  const seen = useInView(stage, { once: true, threshold: 0.45 });
  const reduced = useReducedMotion();
  const [viewport, setViewport] = useState<Viewport>("desktop");
  const [choice, setChoice] = useState(0);
  const [touched, setTouched] = useState(false);

  useEffect(() => {
    if (!seen || reduced || touched) return;
    return runSequence([
      [1200, () => setViewport("tablet")],
      [2400, () => setChoice(1)],
      [3600, () => setViewport("phone")],
      [5600, () => setViewport("desktop")],
    ]);
  }, [seen, reduced, touched]);

  const pick = (index: number) => { setTouched(true); setChoice(index); };

  return (
    <figure className="service-visual digital-visual" data-reveal>
      <div ref={stage} className="digital-stage" data-viewport={viewport} role="img" aria-label={copy.alt}>
        <div className="device-frame" aria-hidden="true">
          <div className="device-chrome"><span className="chrome-dots"><i /><i /><i /></span><span className="chrome-notch" /></div>
          <div className="app">
            <div className="app-head">
              <span className="app-title">{copy.app.title}</span>
              <span className="app-step">{copy.app.step}</span>
              <span className="app-progress"><i /></span>
            </div>
            <div className="app-body">
              <div className="app-main">
                <p className="app-heading">{copy.app.heading}</p>
                <div className="app-options">
                  {copy.app.options.map((option, index) => (
                    <div key={option.title} className={index === choice ? "app-option is-selected" : "app-option"} onClick={() => pick(index)}>
                      <span className="option-mark" />
                      <span className="option-title">{option.title}</span>
                      <span className="option-meta">{option.meta}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="app-summary">
                <span className="summary-label">{copy.app.summary}</span>
                <span className="summary-value" key={choice}>{copy.app.options[choice].title}</span>
                <span className="summary-next">{copy.app.next}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="visual-footer">
        <div className="segmented" role="group" aria-label={copy.viewportLabel}>
          {viewports.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={viewport === id} onClick={() => { setTouched(true); setViewport(id); }}>{label}</button>
          ))}
        </div>
      </div>
    </figure>
  );
}

const STEP = 650;

/* AI & automation — an incoming document is read, its data extracted and checked, and a tidy record appears. */
function WorkflowVisual() {
  const copy = showcases.automation;
  const stage = useRef<HTMLDivElement>(null);
  const seen = useInView(stage, { once: true, threshold: 0.45 });
  const reduced = useReducedMotion();
  const final = 1 + copy.tasks.length + copy.fields.length;
  const [phase, setPhase] = useState(0);
  const [run, setRun] = useState(0);

  useEffect(() => {
    if (reduced) {
      setPhase(final);
      return;
    }
    if (!seen) return;
    setPhase(0);
    const steps: Array<[number, () => void]> = [];
    let delay = 300;
    for (let i = 1; i <= final; i++) {
      steps.push([delay, () => setPhase(i)]);
      delay += i <= copy.tasks.length ? STEP : STEP * 0.6;
    }
    return runSequence(steps);
  }, [seen, reduced, run, final, copy.tasks.length]);

  const taskState = (i: number) => (phase > i + 1 ? "done" : phase === i + 1 ? "active" : "idle");
  const fieldShown = (i: number) => phase >= 1 + copy.tasks.length + i;
  const flowing = phase >= 1 && phase < final;
  const complete = phase >= final;

  return (
    <figure className="service-visual workflow-visual" data-reveal>
      <div ref={stage} className="workflow-stage" role="img" aria-label={copy.alt} data-flowing={flowing || undefined} data-complete={complete || undefined}>
        <div className="workflow-columns" aria-hidden="true">
          <div className="workflow-col">
            <p className="col-label">{copy.steps[0]}</p>
            <div className={phase >= 1 ? "doc is-scanning" : "doc"}>
              <span className="doc-title">{copy.document.title}</span>
              {Array.from({ length: copy.document.lines }, (_, i) => (
                <span key={i} className={`doc-line doc-line-${i}`}><i className={i < copy.fields.length && fieldShown(i) ? "is-marked" : undefined} /></span>
              ))}
              <span className="doc-scan" />
            </div>
          </div>
          <span className="connector connector-a"><i /></span>
          <div className="workflow-col">
            <p className="col-label">{copy.steps[1]}</p>
            <ol className="tasks">
              {copy.tasks.map((task, i) => <li key={task} data-state={taskState(i)}><span className="task-dot" />{task}</li>)}
            </ol>
          </div>
          <span className="connector connector-b"><i /></span>
          <div className="workflow-col">
            <p className="col-label">{copy.steps[2]}</p>
            <dl className="record">
              {copy.fields.map((field, i) => (
                <div key={field.key} className={fieldShown(i) ? "is-filled" : undefined}><dt>{field.key}</dt><dd>{field.value}</dd></div>
              ))}
              <p className="record-status">{copy.status}</p>
            </dl>
          </div>
        </div>
      </div>
      <div className="visual-footer">
        {!reduced && (
          <button type="button" className="replay" disabled={!complete} onClick={() => setRun((value) => value + 1)}>
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.5-3.6M13 2.5v2.5h-2.5" /></svg>
            {site.interface.replay}
          </button>
        )}
      </div>
    </figure>
  );
}

export function ServiceVisual({ kind }: { kind: Discipline }) {
  if (kind === "digital") return <DigitalVisual />;
  if (kind === "automation") return <WorkflowVisual />;
  return <GeometryModel />;
}
