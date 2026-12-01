"use client";

import { useEffect, useState, type RefObject } from "react";

const reducedQuery = "(prefers-reduced-motion: reduce)";

/**
 * Page-level motion controller.
 * - `[data-reveal]` receives `.in-view` once it enters the viewport (one-shot editorial reveals).
 * - `[data-progress]` receives a continuous `--progress` (0 → 1) while it travels through the viewport.
 *   `data-progress="exit"` measures from the element's top touching the viewport top until it has left;
 *   the default measures from the element entering at the bottom until its end reaches the middle.
 * With reduced motion neither runs: CSS shows every element in its settled state.
 */
export function EditorialMotion() {
  useEffect(() => {
    const root = document.documentElement;
    if (window.matchMedia(reducedQuery).matches || !("IntersectionObserver" in window)) {
      root.dataset.motion = "reduced";
      return;
    }
    root.dataset.motion = "full";

    const reveal = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("in-view");
        reveal.unobserve(entry.target);
      }
    }, { threshold: 0.18, rootMargin: "0px 0px -6% 0px" });
    document.querySelectorAll("[data-reveal]").forEach((element) => reveal.observe(element));

    const active = new Set<HTMLElement>();
    const tracked = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const element = entry.target as HTMLElement;
        if (entry.isIntersecting) active.add(element);
        else active.delete(element);
      }
      schedule();
    }, { rootMargin: "10% 0px 10% 0px" });
    document.querySelectorAll<HTMLElement>("[data-progress]").forEach((element) => tracked.observe(element));

    let frame = 0;
    function update() {
      frame = 0;
      const vh = window.innerHeight;
      for (const element of active) {
        const rect = element.getBoundingClientRect();
        const exit = element.dataset.progress === "exit";
        const start = exit ? 0 : vh;
        const distance = exit ? Math.max(rect.height, 1) : Math.max(rect.height + vh * 0.5, 1);
        const value = Math.min(1, Math.max(0, (start - rect.top) / distance));
        element.style.setProperty("--progress", value.toFixed(4));
      }
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();

    return () => {
      reveal.disconnect();
      tracked.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return null;
}

export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia(reducedQuery);
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  return reduced;
}

/** Reports whether an element is on screen. With `once`, it stays true after the first appearance. */
export function useInView(ref: RefObject<Element | null>, { once = false, threshold = 0.35 } = {}) {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || !("IntersectionObserver" in window)) {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting);
      if (entry.isIntersecting && once) observer.disconnect();
    }, { threshold });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref, once, threshold]);
  return inView;
}
