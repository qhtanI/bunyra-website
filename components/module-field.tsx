"use client";

import { useEffect, useRef, useState } from "react";
import { site } from "@/lib/content";

/*
 * Bunyra hero visual: one field of square modules — building blocks — that assembles into
 * three formations — an interface layout, a document → processing → record flow, and a modelled
 * object. Dependency-free Canvas 2D. Motion stops when off screen, when paused, and entirely with
 * reduced motion (formations then switch instantly and nothing animates on its own).
 */

type Vec = [number, number, number];
type Formation = { points: Vec[]; accent: boolean[]; hidden: boolean[]; lines: Vec[][]; flows: Vec[][] };

const COUNT = 540;
const CYCLE = 5600;
const MORPH = 1500;
const INK = [17, 17, 20] as const;
const ACCENT = [255, 90, 31] as const;

function seeded(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

// ── primitives (2D on the formation plane; z added later) ──
type P2 = [number, number];
const row = (x0: number, x1: number, y: number, step: number): P2[] => {
  const n = Math.max(1, Math.round(Math.abs(x1 - x0) / step));
  return Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, y]);
};
const column = (x: number, y0: number, y1: number, step: number): P2[] => row(y0, y1, 0, step).map(([y]) => [x, y]);
const outline = (x0: number, y0: number, x1: number, y1: number, step: number): P2[] => [
  ...row(x0, x1, y0, step).slice(0, -1), ...column(x1, y0, y1, step).slice(0, -1),
  ...row(x1, x0, y1, step).slice(0, -1), ...column(x0, y1, y0, step).slice(0, -1),
];
const grid = (x0: number, y0: number, x1: number, y1: number, step: number): P2[] =>
  column(0, y0, y1, step).flatMap(([, y]) => row(x0, x1, y, step));
const box = (x0: number, y0: number, x1: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];

function rotate([x, y, z]: Vec, yaw: number, pitch: number): Vec {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
  return [x1, y * cp - z1 * sp, y * sp + z1 * cp];
}

class Builder {
  points: Vec[] = [];
  accent: boolean[] = [];
  lines: Vec[][] = [];
  flows: Vec[][] = [];
  constructor(private yaw: number, private pitch: number) {}
  private place = ([x, y]: P2, z = 0): Vec => rotate([x, y, z], this.yaw, this.pitch);
  add(points: P2[], z = 0, accent = false) {
    for (const p of points) { this.points.push(this.place(p, z)); this.accent.push(accent); }
  }
  line(points: P2[], z = 0) { this.lines.push(points.map((p) => this.place(p, z))); }
  flow(points: [P2, number][]) { const path = points.map(([p, z]) => this.place(p, z)); this.lines.push(path); this.flows.push(path); }
  addRaw(point: Vec, accent = false) { this.points.push(rotate(point, this.yaw, this.pitch)); this.accent.push(accent); }
  lineRaw(points: Vec[]) { this.lines.push(points.map((p) => rotate(p, this.yaw, this.pitch))); }
}

function interfaceFormation(): Omit<Formation, "hidden"> {
  const b = new Builder(-0.5, 0.12);
  b.add(outline(2, 1.3, -2, -1.3, 0.16));
  b.line(box(2, 1.3, -2, -1.3));
  b.line([[2, 0.98], [-2, 0.98]]);
  b.add(grid(1.74, 1.18, 1.62, 1.08, 0.06), 0, true);
  b.add(row(1.38, 1.08, 1.13, 0.075));
  b.add(row(0.92, 0.66, 1.13, 0.075));
  b.add(grid(-1.66, 1.18, -1.76, 1.08, 0.05));
  b.add(row(1.74, 0.3, 0.74, 0.06));
  b.add(row(1.74, 0.3, 0.66, 0.06));
  b.add(row(1.74, 0.9, 0.48, 0.07));
  const cards: [number, number][] = [[1.74, 0.62], [0.5, -0.62], [-0.74, -1.74]];
  cards.forEach(([x0, x1], i) => {
    b.add(outline(x0, 0.3, x1, -0.82, 0.12), 0, i === 0);
    b.line(box(x0, 0.3, x1, -0.82));
    b.add(grid(x0 - 0.1, 0.2, x1 + 0.1, -0.22, 0.1));
    b.add(row(x0 - 0.1, x0 - 0.62, -0.42, 0.06));
    b.add(row(x0 - 0.1, x0 - 0.42, -0.56, 0.07));
  });
  b.add(grid(1.74, -0.98, 0.94, -1.12, 0.07), 0, true);
  return b;
}

function flowFormation(): Omit<Formation, "hidden"> {
  const b = new Builder(0.36, 0.08);
  const zDoc = 0.45, zProc = 0, zOut = -0.45;
  // incoming document
  b.add(outline(2.05, 1.3, 1.05, -1.3, 0.13), zDoc);
  b.line(box(2.05, 1.3, 1.05, -1.3), zDoc);
  b.add(grid(1.92, 1.12, 1.5, 1.0, 0.06), zDoc);
  const lengths = [0.78, 0.86, 0.62, 0.8, 0.7, 0.84, 0.5, 0.74, 0.4];
  lengths.forEach((length, i) => {
    const y = 0.76 - i * 0.22;
    const marked = i === 1 || i === 4 || i === 6;
    b.add(row(1.92, 1.92 - length, y, 0.065), zDoc);
    if (marked) b.add(row(1.92 - length * 0.15, 1.92 - length * 0.6, y - 0.06, 0.065), zDoc, true);
  });
  // processing column
  [0.9, 0.3, -0.3, -0.9].forEach((y, i) => {
    b.add(outline(0.2, y + 0.2, -0.2, y - 0.2, 0.08), zProc, i < 3);
    b.add(grid(0.06, y + 0.06, -0.06, y - 0.06, 0.06), zProc, i < 3);
  });
  b.line([[0, 0.7], [0, 0.5]], zProc);
  b.line([[0, 0.1], [0, -0.1]], zProc);
  b.line([[0, -0.5], [0, -0.7]], zProc);
  // structured record
  b.add(outline(-0.95, 1.0, -2.05, -1.0, 0.13), zOut);
  b.line(box(-0.95, 1.0, -2.05, -1.0), zOut);
  for (let r = 0; r < 4; r++) {
    const y = 0.72 - r * 0.46;
    b.add(row(-1.08, -1.4, y, 0.065), zOut);
    b.add(row(-1.55, -1.92, y, 0.065), zOut, r < 3);
    if (r < 3) b.line([[-1.0, y - 0.23], [-2.0, y - 0.23]], zOut);
  }
  b.flow([[[1.05, 0], zDoc], [[0.2, 0.9], zProc]]);
  b.flow([[[-0.2, -0.9], zProc], [[-0.95, 0], zOut]]);
  return b;
}

function objectFormation(): Omit<Formation, "hidden"> {
  const b = new Builder(0, 0.42);
  const rings = 14, segments = 36, height = 2.3;
  const ringPoints: Vec[][] = [];
  for (let r = 0; r <= rings; r++) {
    const v = r / rings;
    const radius = 0.98 - 0.24 * Math.sin(Math.PI * v) + 0.05 * v;
    const twist = v * 1.25;
    const y = (v - 0.5) * height;
    const ring: Vec[] = [];
    for (let s = 0; s < segments; s++) {
      const u = (s / segments) * Math.PI * 2;
      const c = Math.cos(u), n = Math.sin(u);
      const px = Math.sign(c) * Math.abs(c) ** (2 / 3.2) * radius;
      const pz = Math.sign(n) * Math.abs(n) ** (2 / 3.2) * radius;
      const point: Vec = [px * Math.cos(twist) - pz * Math.sin(twist), y, px * Math.sin(twist) + pz * Math.cos(twist)];
      ring.push(point);
      b.addRaw(point, r === rings);
    }
    ringPoints.push(ring);
  }
  ringPoints.forEach((ring, r) => { if (r % 3 === 0 || r === rings) b.lineRaw([...ring, ring[0]]); });
  for (let s = 0; s < segments; s += 3) b.lineRaw(ringPoints.map((ring) => ring[s]));
  return b;
}

/** Fit a formation to exactly COUNT modules, ordered right-to-left so morphs sweep in reading direction. */
function normalise(source: Omit<Formation, "hidden">, random: () => number): Formation {
  let indices = source.points.map((_, i) => i);
  if (indices.length > COUNT) indices = Array.from({ length: COUNT }, (_, i) => Math.floor((i * source.points.length) / COUNT));
  const points = indices.map((i) => source.points[i]);
  const accent = indices.map((i) => source.accent[i]);
  const hidden = points.map(() => false);
  while (points.length < COUNT) {
    const j = Math.floor(random() * indices.length);
    points.push(points[j]); accent.push(accent[j]); hidden.push(true);
  }
  const order = points.map((p, i) => i).sort((a, b) => points[b][0] - points[a][0] || points[b][1] - points[a][1]);
  return { points: order.map((i) => points[i]), accent: order.map((i) => accent[i]), hidden: order.map((i) => hidden[i]), lines: source.lines, flows: source.flows };
}

let cache: Formation[] | null = null;
function formations() {
  if (cache) return cache;
  const random = seeded(11);
  cache = [interfaceFormation(), flowFormation(), objectFormation()].map((f) => normalise(f, random));
  return cache;
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export function ModuleField() {
  const copy = site.hero.visual;
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [reduced, setReduced] = useState(false);
  const [cycleKey, setCycleKey] = useState(0);
  const api = useRef<{ go: (index: number) => void; setPlaying: (value: boolean) => void } | null>(null);

  useEffect(() => {
    const element = canvas.current, container = host.current;
    const ctx = element?.getContext("2d");
    if (!element || !container || !ctx) return;
    const motionOff = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Phones, touch devices and modest CPUs still morph between formations, but skip continuous idle
    // rendering (object spin, data packets) so the canvas is idle between transitions.
    const lowPower = window.matchMedia("(max-width: 700px), (pointer: coarse)").matches || (navigator.hardwareConcurrency || 4) <= 4;
    setReduced(motionOff);
    if (motionOff) setPlaying(false);
    const shapes = formations();
    const random = seeded(5);
    const scatter: Vec[] = shapes[0].points.map(() => [(random() - 0.5) * 6, (random() - 0.5) * 3.6, (random() - 0.5) * 3]);
    const lift = shapes[0].points.map(() => (random() - 0.5) * 0.9);

    let width = 0, height = 0, dpr = 1;
    let from: Vec[] = scatter, fromHidden = shapes[0].points.map(() => true), fromAccent = shapes[0].accent;
    let fromLines: Vec[][] = [];
    let target = 0, start = performance.now(), duration = motionOff ? 0 : 1900;
    let spin = 0, last = performance.now();
    let running = !motionOff, visible = true;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    let scroll = 0;
    let frame = 0;

    const objectRotation = (p: Vec, k: number): Vec => (k === 2 ? rotate(p, spin, 0) : p);

    function currentPositions(now: number) {
      const shape = shapes[target];
      const t = duration ? clamp((now - start) / duration) : 1;
      const positions: Vec[] = [];
      const alpha: number[] = [];
      const accent: number[] = [];
      for (let i = 0; i < COUNT; i++) {
        const to = objectRotation(shape.points[i], target);
        const delay = (i / COUNT) * 0.38;
        const local = ease(clamp((t - delay) / (1 - 0.38)));
        const a = from[i];
        const arc = Math.sin(Math.PI * local) * lift[i];
        positions.push([a[0] + (to[0] - a[0]) * local, a[1] + (to[1] - a[1]) * local, a[2] + (to[2] - a[2]) * local + arc]);
        const fa = fromHidden[i] ? 0 : 1, ta = shape.hidden[i] ? 0 : 1;
        alpha.push(fa + (ta - fa) * local);
        accent.push((fromAccent[i] ? 1 : 0) * (1 - local) + (shape.accent[i] ? 1 : 0) * local);
      }
      return { positions, alpha, accent, t };
    }

    function draw(now: number) {
      frame = 0;
      const dt = Math.min(64, now - last);
      last = now;
      if (running && visible && !lowPower && target === 2) spin += dt * 0.00022;
      pointer.x += (pointer.tx - pointer.x) * 0.08;
      pointer.y += (pointer.ty - pointer.y) * 0.08;

      const { positions, alpha, accent, t } = currentPositions(now);
      const yaw = pointer.x * 0.22;
      const pitch = pointer.y * 0.12 + scroll * 0.5;
      const camera = 7.5;
      const scale = Math.min(width / 4.9, height / 3.25);
      const cx = width / 2, cy = height / 2;
      const project = (p: Vec): [number, number, number] => {
        const v = rotate(p, yaw, pitch);
        const k = camera / (camera - v[2]);
        return [cx + v[0] * scale * k, cy - v[1] * scale * k, k];
      };

      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx!.clearRect(0, 0, width, height);

      // construction lines: previous formation fades out while the new one draws in
      const drawLines = (lines: Vec[][], opacity: number, k: number) => {
        if (opacity <= 0.01) return;
        ctx!.strokeStyle = `rgba(${INK.join(",")},${0.16 * opacity})`;
        ctx!.lineWidth = 1;
        ctx!.beginPath();
        for (const line of lines) {
          line.forEach((p, i) => {
            const [x, y] = project(objectRotation(p, k));
            if (i) ctx!.lineTo(x, y); else ctx!.moveTo(x, y);
          });
        }
        ctx!.stroke();
      };
      drawLines(fromLines, 1 - ease(clamp(t * 1.6)), -1);
      drawLines(shapes[target].lines, ease(clamp((t - 0.45) / 0.55)), target);

      // modules, far to near
      const order = positions.map((p, i) => i).filter((i) => alpha[i] > 0.02);
      const projected = positions.map(project);
      order.sort((a, b) => projected[a][2] - projected[b][2]);
      for (const i of order) {
        const [x, y, k] = projected[i];
        const depth = clamp((k - 0.82) / 0.36);
        const size = (accent[i] > 0.5 ? 3.4 : 2.6) * k;
        const mixc = accent[i];
        const r = INK[0] + (ACCENT[0] - INK[0]) * mixc, g = INK[1] + (ACCENT[1] - INK[1]) * mixc, bl = INK[2] + (ACCENT[2] - INK[2]) * mixc;
        ctx!.fillStyle = `rgba(${r | 0},${g | 0},${bl | 0},${alpha[i] * (0.22 + 0.78 * depth * depth)})`;
        ctx!.fillRect(x - size / 2, y - size / 2, size, size);
      }

      // data packets travel the flow lines in the automation formation
      if (target === 1 && t >= 1) {
        const phase = running ? (now % 1600) / 1600 : 0.5;
        ctx!.fillStyle = `rgb(${ACCENT.join(",")})`;
        for (const [index, path] of shapes[1].flows.entries()) {
          const local = (phase + index * 0.5) % 1;
          const a = project(path[0]), b2 = project(path[path.length - 1]);
          const x = a[0] + (b2[0] - a[0]) * local, y = a[1] + (b2[1] - a[1]) * local;
          ctx!.globalAlpha = Math.sin(Math.PI * local);
          ctx!.fillRect(x - 3, y - 3, 6, 6);
        }
        ctx!.globalAlpha = 1;
      }

      const settling = Math.abs(pointer.tx - pointer.x) + Math.abs(pointer.ty - pointer.y) > 0.002;
      const idle = running && !lowPower && (target === 2 || target === 1);
      if (visible && (t < 1 || settling || idle)) frame = requestAnimationFrame(draw);
    }

    function request() {
      if (!frame) frame = requestAnimationFrame(draw);
    }

    function go(index: number) {
      const now = performance.now();
      const snapshot = currentPositions(now);
      from = snapshot.positions;
      fromHidden = snapshot.alpha.map((a) => a < 0.5);
      fromAccent = snapshot.accent.map((a) => a > 0.5);
      fromLines = shapes[target].lines.map((line) => line.map((p) => objectRotation(p, target)));
      target = index;
      start = now;
      duration = motionOff ? 0 : MORPH;
      request();
    }

    api.current = {
      go,
      setPlaying(value: boolean) { running = value && !motionOff; last = performance.now(); request(); },
    };

    const resize = new ResizeObserver(() => {
      const rect = element.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width; height = rect.height;
      element.width = Math.round(width * dpr);
      element.height = Math.round(height * dpr);
      request();
    });
    resize.observe(element);

    const io = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) { last = performance.now(); request(); } });
    io.observe(container);

    const onPointer = (event: PointerEvent) => {
      if (motionOff || event.pointerType !== "mouse") return;
      const rect = container.getBoundingClientRect();
      pointer.tx = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
      pointer.ty = clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1);
      request();
    };
    const onLeave = () => { pointer.tx = 0; pointer.ty = 0; request(); };
    const onScroll = () => {
      if (motionOff) return;
      const section = container.closest("section");
      if (!section) return;
      const rect = section.getBoundingClientRect();
      scroll = clamp(-rect.top / Math.max(rect.height, 1));
      if (visible) request();
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("scroll", onScroll, { passive: true });

    request();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onPointer);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll);
      api.current = null;
    };
  }, []);

  // Autoplay through the three formations while playing and on screen.
  useEffect(() => {
    if (!playing || reduced) return;
    const timer = setTimeout(() => {
      const next = (active + 1) % copy.formations;
      setActive(next);
      api.current?.go(next);
      setCycleKey((k) => k + 1);
    }, active === 0 && cycleKey === 0 ? CYCLE + 600 : CYCLE);
    return () => clearTimeout(timer);
  }, [playing, reduced, active, cycleKey, copy.formations]);

  useEffect(() => { api.current?.setPlaying(playing); }, [playing]);

  return (
    <div className="module-field" ref={host} data-playing={playing || undefined}>
      <canvas ref={canvas} role="img" aria-label={copy.alt} />
      <div className="field-caption">
        {!reduced && (
          <button type="button" className="field-toggle" onClick={() => setPlaying((value) => !value)} aria-label={playing ? copy.pause : copy.play}>
            <svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true" fill="currentColor">
              {playing ? <path d="M4 3h3v10H4zM9 3h3v10H9z" /> : <path d="M4.5 2.5v11l9-5.5z" />}
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
