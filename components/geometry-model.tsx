"use client";

import { useEffect, useRef, useState } from "react";
import { showcases } from "@/lib/content";
import { asset } from "@/lib/paths";
import { useInView, useReducedMotion } from "./motion";

/*
 * A small, dependency-free 3D renderer for the engineering demonstration.
 * One parametric form (a twisted, waisted superellipse vessel) is drawn in three states:
 * 0 = wireframe, 1 = technical model (matte CAD shading + annotations), 2 = rendered material.
 * Values between states blend continuously. Rotation follows scrolling and pointer drag only,
 * so nothing moves on its own after the short introductory sequence.
 */

type Vec = [number, number, number];
type Mesh = { rings: number; segments: number; points: Vec[][]; lineEvery: [number, number] };
const HEIGHT = 2.3;

function buildMesh(RINGS: number, SEGMENTS: number, lineEvery: [number, number]): Mesh {
  const rings: Vec[][] = [];
  for (let r = 0; r <= RINGS; r++) {
    const v = r / RINGS;
    const radius = 1.02 - 0.24 * Math.sin(Math.PI * v) + 0.06 * v;
    const twist = v * 1.25;
    const y = (v - 0.5) * HEIGHT;
    const ring: Vec[] = [];
    for (let s = 0; s < SEGMENTS; s++) {
      const u = (s / SEGMENTS) * Math.PI * 2;
      const c = Math.cos(u), n = Math.sin(u);
      // superellipse (n = 3.2) gives softened, machined corners
      const px = Math.sign(c) * Math.abs(c) ** (2 / 3.2) * radius;
      const pz = Math.sign(n) * Math.abs(n) ** (2 / 3.2) * radius;
      ring.push([px * Math.cos(twist) - pz * Math.sin(twist), y, px * Math.sin(twist) + pz * Math.cos(twist)]);
    }
    rings.push(ring);
  }
  return { rings: RINGS, segments: SEGMENTS, points: rings, lineEvery };
}

// Dense mesh for large canvases; a lighter one for small screens and modest devices.
// Construction lines are stroked on a coarser grid so the wireframe stays legible at either density.
const meshes: { fine?: Mesh; light?: Mesh } = {};
const getMesh = (fine: boolean) => fine
  ? (meshes.fine ??= buildMesh(40, 100, [2, 2]))
  : (meshes.light ??= buildMesh(24, 60, [1, 1]));
const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => 1 - (1 - t) ** 3;

function normalize(v: Vec): Vec {
  const length = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / length, v[1] / length, v[2] / length];
}

const LIGHT = normalize([-0.45, 0.75, 0.55]);
const HALF = normalize([LIGHT[0], LIGHT[1], LIGHT[2] + 1]);

function draw(ctx: CanvasRenderingContext2D, mesh: Mesh, width: number, height: number, angle: number, mode: number, accent: string) {
  const RINGS = mesh.rings, SEGMENTS = mesh.segments;
  const [ringStep, segmentStep] = mesh.lineEvery;
  ctx.clearRect(0, 0, width, height);
  const tilt = 0.42;
  const ca = Math.cos(angle), sa = Math.sin(angle), ct = Math.cos(tilt), st = Math.sin(tilt);
  const scale = Math.min(width, height) * 0.22;
  const cx = width / 2, cy = height * 0.53;
  const camera = 6.2;

  const view = (p: Vec): Vec => {
    const x = p[0] * ca + p[2] * sa;
    const z0 = -p[0] * sa + p[2] * ca;
    const y = p[1] * ct - z0 * st;
    const z = p[1] * st + z0 * ct;
    return [x, y, z];
  };
  const project = (p: Vec): [number, number] => {
    const k = camera / (camera - p[2]);
    return [cx + p[0] * scale * k, cy - p[1] * scale * k];
  };

  const viewed = mesh.points.map((ring) => ring.map(view));
  const screen = viewed.map((ring) => ring.map(project));

  const fill = clamp(mode);
  const material = clamp(mode - 1);
  const technical = clamp(1 - Math.abs(mode - 1) * 1.6);

  // Ground shadow grows in as the form becomes a physical object.
  if (fill > 0) {
    const [gx, gy] = project(view([0, -HEIGHT / 2 - 0.08, 0]));
    const gradient = ctx.createRadialGradient(gx, gy, 0, gx, gy, scale * 1.35);
    gradient.addColorStop(0, `rgba(20,20,24,${0.22 * fill})`);
    gradient.addColorStop(1, "rgba(20,20,24,0)");
    ctx.save();
    ctx.translate(gx, gy);
    ctx.scale(1, 0.22);
    ctx.translate(-gx, -gy);
    ctx.fillStyle = gradient;
    ctx.fillRect(gx - scale * 1.5, gy - scale * 1.5, scale * 3, scale * 3);
    ctx.restore();
  }

  type Face = { depth: number; points: [number, number][]; shade: number; spec: number; env: number; front: boolean; metal: number; r: number; s: number };
  const faces: Face[] = [];
  for (let r = 0; r < RINGS; r++) {
    for (let s = 0; s < SEGMENTS; s++) {
      const t = (s + 1) % SEGMENTS;
      const a = viewed[r][s], b = viewed[r][t], c = viewed[r + 1][t], d = viewed[r + 1][s];
      const e1: Vec = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const e2: Vec = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
      // e2 × e1 points away from the axis (outward) for this winding.
      let normal = normalize([e2[1] * e1[2] - e2[2] * e1[1], e2[2] * e1[0] - e2[0] * e1[2], e2[0] * e1[1] - e2[1] * e1[0]]);
      const centre: Vec = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2];
      const toCamera = normalize([-centre[0], -centre[1], camera - centre[2]]);
      const front = normal[0] * toCamera[0] + normal[1] * toCamera[1] + normal[2] * toCamera[2] > 0;
      if (!front) normal = [-normal[0], -normal[1], -normal[2]];
      const lambert = Math.max(0, normal[0] * LIGHT[0] + normal[1] * LIGHT[1] + normal[2] * LIGHT[2]);
      const spec = Math.max(0, normal[0] * HALF[0] + normal[1] * HALF[1] + normal[2] * HALF[2]) ** 28;
      // Studio environment: a soft vertical light box to one side, a dimmer one opposite, and a bright ceiling.
      const box = Math.exp(-((normal[0] + 0.38) ** 2) / 0.04) + 0.55 * Math.exp(-((normal[0] - 0.6) ** 2) / 0.025);
      const env = 0.55 * box + 0.35 * Math.max(0, normal[1]);
      faces.push({
        depth: (a[2] + b[2] + c[2] + d[2]) / 4,
        points: [screen[r][s], screen[r][t], screen[r + 1][t], screen[r + 1][s]],
        shade: front ? lambert : lambert * 0.35,
        spec: front ? spec : 0,
        env: front ? env : env * 0.4,
        front,
        metal: 0,
        r,
        s,
      });
    }
  }
  // Material tone per face, then a light neighbourhood blur so the twisted quads read as one smooth surface.
  const raw = faces.map((face) => clamp(84 + 52 * face.shade + 170 * face.env + 100 * face.spec + (face.front ? 0 : -36), 34, 248));
  for (let r = 0; r < RINGS; r++) {
    for (let s = 0; s < SEGMENTS; s++) {
      const i = r * SEGMENTS + s;
      let sum = raw[i] * 4, weight = 4;
      for (const [dr, ds] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const rr = r + dr;
        if (rr < 0 || rr >= RINGS) continue;
        const j = rr * SEGMENTS + ((s + ds + SEGMENTS) % SEGMENTS);
        if (faces[j].front !== faces[i].front) continue;
        sum += raw[j];
        weight += 1;
      }
      faces[i].metal = sum / weight;
    }
  }
  faces.sort((x, y) => x.depth - y.depth);

  ctx.lineJoin = "round";
  for (const face of faces) {
    const [p0, p1, p2, p3] = face.points;
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.lineTo(p1[0], p1[1]);
    ctx.lineTo(p2[0], p2[1]);
    ctx.lineTo(p3[0], p3[1]);
    ctx.closePath();
    if (fill > 0) {
      const matte = 168 + 70 * face.shade;
      const value = mix(matte, face.metal, material);
      ctx.fillStyle = `rgba(${Math.round(value - 2)},${Math.round(value)},${Math.round(value + 3)},${fill})`;
      ctx.fill();
    }
    if (fill > 0) {
      // Seal anti-aliasing seams between neighbouring faces.
      ctx.strokeStyle = ctx.fillStyle;
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }
    const edge = fill > 0 ? (1 - material) * 0.32 : face.front ? 0.62 : 0.16;
    const ringLine = face.r % ringStep === 0, segmentLine = face.s % segmentStep === 0, topLine = face.r === RINGS - 1;
    if (edge > 0.01 && (ringLine || segmentLine || topLine)) {
      ctx.beginPath();
      if (ringLine) { ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); }
      if (segmentLine) { ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p3[0], p3[1]); }
      if (topLine) { ctx.moveTo(p3[0], p3[1]); ctx.lineTo(p2[0], p2[1]); }
      ctx.strokeStyle = `rgba(28,28,32,${edge})`;
      ctx.lineWidth = fill > 0 ? 0.6 : 0.75;
      ctx.stroke();
    }
  }

  if (technical > 0.01) {
    ctx.save();
    ctx.globalAlpha = technical;
    // Highlighted rim, like a selected edge in CAD.
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    screen[RINGS].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.stroke();

    // Centre axis.
    const [ax, ay] = project(view([0, HEIGHT / 2 + 0.45, 0]));
    const [bx, by] = project(view([0, -HEIGHT / 2 - 0.3, 0]));
    ctx.setLineDash([3, 4]);
    ctx.strokeStyle = "rgba(28,28,32,.45)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
    ctx.setLineDash([]);

    // Height dimension, kept to the screen-left of the form.
    const top = project(view([0, HEIGHT / 2, 0]))[1];
    const bottom = project(view([0, -HEIGHT / 2, 0]))[1];
    const x = cx - scale * 1.75;
    ctx.strokeStyle = "rgba(28,28,32,.55)";
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x, bottom);
    ctx.moveTo(x - 5, top);
    ctx.lineTo(x + 5, top);
    ctx.moveTo(x - 5, bottom);
    ctx.lineTo(x + 5, bottom);
    ctx.stroke();
    ctx.fillStyle = "rgba(28,28,32,.75)";
    ctx.font = `500 ${Math.max(10, scale * 0.085)}px Geist, Arial, sans-serif`;
    ctx.textAlign = "center";
    ctx.save();
    ctx.translate(x - 10, (top + bottom) / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("H 230", 0, 0);
    ctx.restore();
    const base = Math.max(...screen[0].map(([, y]) => y));
    ctx.fillText("Ø 204", cx, base + Math.max(18, scale * 0.16));
    ctx.restore();
  }
}

export function GeometryModel() {
  const mockup = showcases.engineering;
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const seen = useInView(stage, { once: true, threshold: 0.45 });
  const reduced = useReducedMotion();
  const [stageIndex, setStageIndex] = useState(0);
  const [touched, setTouched] = useState(false);
  const [ready, setReady] = useState(false);
  const target = useRef(0);
  const render = useRef<() => void>(() => {});

  useEffect(() => {
    const element = canvas.current;
    const host = stage.current;
    const ctx = element?.getContext("2d");
    if (!element || !host || !ctx) return;
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#ff5a1f";
    const motionOff = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0, height = 0, dpr = 1, fine = false;
    const capable = (navigator.hardwareConcurrency || 4) >= 6;
    let mode = target.current;
    let drag = 0;
    let scroll = 0;
    let frame = 0;
    let tween: { from: number; start: number } | null = null;

    function paint(now: number) {
      frame = 0;
      if (tween) {
        const t = clamp((now - tween.start) / 950);
        mode = mix(tween.from, target.current, ease(t));
        if (t >= 1) tween = null;
      }
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(ctx!, getMesh(fine), width, height, -0.55 + scroll + drag, mode, accent);
      if (tween) frame = requestAnimationFrame(paint);
    }
    function request() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    render.current = () => {
      if (motionOff) {
        mode = target.current;
        request();
        return;
      }
      tween = { from: mode, start: performance.now() };
      request();
    };

    const resize = new ResizeObserver(() => {
      const box = element.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = box.width;
      height = box.height;
      fine = capable && width >= 480;
      element.width = Math.round(width * dpr);
      element.height = Math.round(height * dpr);
      request();
    });
    resize.observe(element);

    function onScroll() {
      if (motionOff) return;
      const box = host!.getBoundingClientRect();
      if (box.bottom < 0 || box.top > window.innerHeight) return;
      scroll = clamp((window.innerHeight - box.top) / (window.innerHeight + box.height)) * 1.9;
      request();
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    let pointer: { id: number; x: number; base: number } | null = null;
    const down = (event: PointerEvent) => {
      pointer = { id: event.pointerId, x: event.clientX, base: drag };
      element.setPointerCapture(event.pointerId);
      host.dataset.dragging = "true";
    };
    const move = (event: PointerEvent) => {
      if (!pointer || pointer.id !== event.pointerId) return;
      drag = pointer.base + (event.clientX - pointer.x) * 0.012;
      request();
    };
    const up = () => {
      pointer = null;
      delete host.dataset.dragging;
    };
    element.addEventListener("pointerdown", down);
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerup", up);
    element.addEventListener("pointercancel", up);

    setReady(true);
    request();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener("scroll", onScroll);
      element.removeEventListener("pointerdown", down);
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerup", up);
      element.removeEventListener("pointercancel", up);
    };
  }, []);

  useEffect(() => {
    target.current = stageIndex;
    render.current();
  }, [stageIndex]);

  useEffect(() => {
    if (reduced) {
      setStageIndex(2);
      return;
    }
    if (!seen || touched) return;
    const timers = [setTimeout(() => setStageIndex(1), 1100), setTimeout(() => setStageIndex(2), 2700)];
    return () => timers.forEach(clearTimeout);
  }, [seen, reduced, touched]);

  return (
    <figure className="service-visual engineering-visual" data-reveal>
      <div ref={stage} className="engineering-stage" data-ready={ready || undefined} data-stage={stageIndex}>
        <canvas ref={canvas} role="img" aria-label={mockup.alt} />
        <div className="engineering-fallback" aria-hidden="true">
          {(["wire", "model", "material"] as const).map((name) => <img key={name} src={asset(`/visuals/geometry-${name}.svg`)} width={128} height={118} alt="" />)}
        </div>
        <span className="drag-hint" aria-hidden="true">{mockup.hint}</span>
      </div>
      <div className="visual-footer">
        <div className="segmented" role="group" aria-label={mockup.stageLabel}>
          {mockup.stages.map((label, i) => (
            <button key={label} type="button" aria-pressed={stageIndex === i} onClick={() => { setTouched(true); setStageIndex(i); }}>{label}</button>
          ))}
        </div>
      </div>
    </figure>
  );
}
