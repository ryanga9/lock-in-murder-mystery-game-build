"use client";

// The landing header: a lodge in a live thunderstorm. The scenery is SVG (two
// copies: night, and the same scene lit by lightning); the rain and the forked
// bolts are drawn on a canvas every frame, so no two strikes are the same.

import { useEffect, useRef } from "react";

const W = 800;
const H = 500;
const GROUND = 418;

function Pine({ x, h, fill }: { x: number; h: number; fill: string }) {
  const w = h * 0.42;
  return (
    <g fill={fill}>
      <rect x={x - 2} y={GROUND - 8} width="4" height="10" />
      {[0, 0.28, 0.54].map((t, i) => {
        const top = GROUND - h + h * t * 0.9;
        const half = (w / 2) * (0.5 + t * 0.95);
        const base = top + h * 0.46;
        return <path key={i} d={`M${x} ${top} L${x + half} ${base} L${x - half} ${base}Z`} />;
      })}
    </g>
  );
}

/** The scenery. `lit` is the same picture as lightning shows it. */
function Scene({ lit, part }: { lit?: boolean; part: "sky" | "land" }) {
  const id = `${lit ? "lit" : "dark"}-${part}`;
  const sky = part === "sky";
  const c = lit
    ? { sky0: "#56637d", sky1: "#aab6cc", far: "#56617a", mid: "#3d4658", near: "#262c38", wall: "#3a4250", roof: "#232832", trim: "#596275", ground: "#2d3340", pine: "#171c25", cloud: "#dfe6f5" }
    : { sky0: "#07090d", sky1: "#1d2330", far: "#161a22", mid: "#11141a", near: "#0c0e12", wall: "#0d0f13", roof: "#08090c", trim: "#14171d", ground: "#090a0d", pine: "#07080a", cloud: "#39414f" };
  const cloudA = lit ? [0.87, 0.9, 0.96] : [0.15, 0.17, 0.22];
  const cloudB = lit ? [0.75, 0.8, 0.9] : [0.09, 0.1, 0.14];
  return (
    <svg className={`storm-scene${lit ? " lit" : ""}`} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.sky0} />
          <stop offset="1" stopColor={c.sky1} />
        </linearGradient>
        <filter id={`cloud-${id}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.006 0.016" numOctaves="5" seed={lit ? 11 : 11} />
          <feColorMatrix values={`0 0 0 0 ${cloudA[0]}  0 0 0 0 ${cloudA[1]}  0 0 0 0 ${cloudA[2]}  1.9 0 0 0 -0.62`} />
        </filter>
        <filter id={`cloud2-${id}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.011 0.03" numOctaves="4" seed="4" />
          <feColorMatrix values={`0 0 0 0 ${cloudB[0]}  0 0 0 0 ${cloudB[1]}  0 0 0 0 ${cloudB[2]}  2.2 0 0 0 -0.85`} />
        </filter>
        <linearGradient id={`fade-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.75" stopColor="#fff" />
          <stop offset="1" stopColor="#000" />
        </linearGradient>
        <mask id={`cloudmask-${id}`}>
          <rect width={W * 2} height="300" fill={`url(#fade-${id})`} />
        </mask>
        <radialGradient id={`lamp-${id}`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffb648" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffb648" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`wet-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffb648" stopOpacity="0.4" />
          <stop offset="1" stopColor="#ffb648" stopOpacity="0" />
        </linearGradient>
      </defs>

      {sky && (
        <>
      <rect width={W} height={H} fill={`url(#sky-${id})`} />
      <g mask={`url(#cloudmask-${id})`}>
        <g className="cloud-drift slow">
          <rect width={W * 2} height="300" filter={`url(#cloud-${id})`} />
        </g>
        <g className="cloud-drift">
          <rect width={W * 2} height="300" filter={`url(#cloud2-${id})`} />
        </g>
      </g>
        </>
      )}
      {!sky && (
        <>
      <path d="M0 330 L90 210 L150 262 L250 150 L330 250 L420 190 L520 280 L610 205 L700 270 L800 220 V500 H0Z" fill={c.far} />
      {lit && <path d="M250 150 L282 190 L262 186 L250 205 L236 184 L222 190Z M610 205 L632 232 L612 228 L600 240Z" fill="#c8d2e6" opacity="0.7" />}
      <path d="M0 372 L120 290 L230 352 L350 280 L480 360 L600 300 L800 368 V500 H0Z" fill={c.mid} />
      <path d="M0 404 L160 356 L330 398 L520 366 L800 402 V500 H0Z" fill={c.near} />

      {[40, 78, 118, 610, 668, 712, 760].map((x, i) => (
        <Pine key={x} x={x} h={86 + ((i * 37) % 52)} fill={c.pine} />
      ))}

      {/* The lodge */}
      <g>
        <rect x="246" y="330" width="330" height="90" fill={c.wall} />
        <path d="M228 334 L410 226 L592 334 L578 344 L410 244 L242 344Z" fill={c.roof} />
        <path d="M246 334 L410 238 L574 334Z" fill={c.wall} />
        <rect x="486" y="236" width="30" height="62" fill={c.roof} />
        <rect x="482" y="230" width="38" height="9" fill={c.trim} />
        <rect x="170" y="362" width="80" height="58" fill={c.wall} />
        <path d="M160 366 L210 336 L260 366Z" fill={c.roof} />
        <rect x="572" y="368" width="70" height="52" fill={c.wall} />
        <path d="M564 372 L607 346 L650 372Z" fill={c.roof} />
        <path d="M330 392 H490 V398 H330Z" fill={c.roof} />
        {[338, 372, 448, 482].map((x) => (
          <rect key={x} x={x} y="396" width="6" height="24" fill={c.trim} />
        ))}
        {lit &&
          [346, 358, 370, 382, 394, 406].map((y) => <path key={y} d={`M246 ${y} H576`} stroke="#252b36" strokeWidth="1.5" />)}
        {/* dark windows */}
        {[
          [276, 356, 26, 34],
          [514, 356, 26, 34],
          [190, 380, 20, 24],
          [596, 384, 20, 22],
          [346, 300, 24, 26],
        ].map(([x, y, w, h]) => (
          <g key={`${x}-${y}`}>
            <rect x={x} y={y} width={w} height={h} fill={lit ? "#8e9bb5" : "#12151b"} />
            <path d={`M${x + w / 2} ${y} v${h} M${x} ${y + h / 2} h${w}`} stroke={c.roof} strokeWidth="2" />
          </g>
        ))}
        <rect x="398" y="372" width="26" height="48" fill={c.roof} />
      </g>

      {/* The lit windows and their glow */}
      <g className="window-glow">
        <circle cx="462" cy="372" r="92" fill={`url(#lamp-${id})`} />
        <rect x="446" y="352" width="32" height="40" fill="#ffb648" />
        <path d="M462 352 v40 M446 372 h32" stroke="#5a3a10" strokeWidth="3" />
        <rect x="398" y="290" width="26" height="22" fill="#e49a35" opacity="0.75" />
        <path d="M411 290 v22" stroke="#5a3a10" strokeWidth="2" />
      </g>

      <rect y={GROUND} width={W} height={H - GROUND} fill={c.ground} />
      <path className="window-glow" d={`M440 ${GROUND} H484 L500 ${H} H424Z`} fill={`url(#wet-${id})`} />
      {[0, 1, 2].map((i) => (
        <ellipse key={i} className={`puddle p${i}`} cx={[150, 560, 330][i]} cy={[452, 464, 478][i]} rx={[60, 80, 46][i]} ry="5" fill={lit ? "#aab6cc" : "#1a1f29"} opacity="0.6" />
      ))}
        </>
      )}
    </svg>
  );
}

interface Drop {
  x: number;
  y: number;
  z: number;
}
interface Bolt {
  paths: { pts: [number, number][]; width: number }[];
  born: number;
  life: number;
}

function makeBolt(now: number): Bolt {
  const paths: Bolt["paths"] = [];
  const grow = (x: number, y: number, endY: number, drift: number, width: number, depth: number) => {
    const pts: [number, number][] = [[x, y]];
    while (y < endY) {
      y += 10 + Math.random() * 22;
      x += drift + (Math.random() - 0.5) * 44;
      pts.push([x, y]);
      if (depth < 2 && Math.random() < 0.16) {
        grow(x, y, y + 50 + Math.random() * 120, (Math.random() - 0.5) * 16, width * 0.5, depth + 1);
      }
    }
    paths.push({ pts, width });
  };
  const startX = W * (0.12 + Math.random() * 0.76);
  grow(startX, -10, 300 + Math.random() * 90, (Math.random() - 0.5) * 7, 3.2, 0);
  return { paths, born: now, life: 420 + Math.random() * 260 };
}

/** Lightning does not fade smoothly: it stutters. */
function flicker(t: number): number {
  if (t < 0 || t > 1) return 0;
  const pulses = t < 0.12 ? 1 : t < 0.2 ? 0.25 : t < 0.34 ? 0.9 : t < 0.42 ? 0.15 : t < 0.55 ? 0.6 : (1 - t) * 0.7;
  return Math.max(0, pulses);
}

export function StormHero() {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const boltCanvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = wrap.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    const ctx = cv.getContext("2d");
    const bcv = boltCanvas.current;
    const bctx = bcv?.getContext("2d");
    if (!ctx || !bcv || !bctx) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let width = 0;
    let height = 0;
    let scale = 1;
    let offsetX = 0;
    let offsetY = 0;
    const resize = () => {
      const r = el.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = r.width;
      height = r.height;
      cv.width = Math.round(width * dpr);
      cv.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bcv.width = cv.width;
      bcv.height = cv.height;
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Match the SVG's "xMidYMax slice" so bolts land where the scenery is.
      scale = Math.max(width / W, height / H);
      offsetX = (width - W * scale) / 2;
      offsetY = height - H * scale;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    const drops: Drop[] = Array.from({ length: 230 }, () => ({ x: Math.random(), y: Math.random(), z: 0.35 + Math.random() * 0.65 }));
    const splashes: { x: number; y: number; t: number }[] = [];
    let bolt: Bolt | null = null;
    let nextStrike = performance.now() + 900;
    let last = performance.now();
    let raf = 0;
    let visible = true;

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (!visible) {
        last = now;
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, width, height);
      bctx.clearRect(0, 0, width, height);

      if (now >= nextStrike) {
        bolt = makeBolt(now);
        // Sometimes a second strike follows hard on the first.
        nextStrike = now + (Math.random() < 0.25 ? 500 + Math.random() * 500 : 3800 + Math.random() * 5200);
      }
      let flash = 0;
      if (bolt) {
        const t = (now - bolt.born) / bolt.life;
        flash = flicker(t);
        if (t >= 1) bolt = null;
      }
      el.style.setProperty("--flash", flash.toFixed(3));

      if (bolt && flash > 0.05) {
        bctx.save();
        bctx.translate(offsetX, offsetY);
        bctx.scale(scale, scale);
        bctx.lineJoin = "round";
        bctx.lineCap = "round";
        for (const pass of [
          { blur: 28, color: `rgba(150,180,255,${0.55 * flash})`, grow: 5 },
          { blur: 8, color: `rgba(215,228,255,${0.9 * flash})`, grow: 1.5 },
          { blur: 0, color: `rgba(255,255,255,${flash})`, grow: 0 },
        ]) {
          bctx.shadowColor = "rgba(170,195,255,1)";
          bctx.shadowBlur = pass.blur;
          bctx.strokeStyle = pass.color;
          for (const p of bolt.paths) {
            bctx.lineWidth = p.width + pass.grow;
            bctx.beginPath();
            p.pts.forEach(([x, y], i) => (i ? bctx.lineTo(x, y) : bctx.moveTo(x, y)));
            bctx.stroke();
          }
        }
        bctx.restore();
      }

      // Rain: near drops are longer, faster and brighter.
      const groundY = offsetY + GROUND * scale;
      ctx.lineCap = "round";
      for (const d of drops) {
        const speed = (700 + 900 * d.z) * dt;
        d.y += speed / height;
        d.x -= (speed * 0.22) / width;
        if (d.y > 1.05 || d.x < -0.05) {
          if (d.z > 0.8 && Math.random() < 0.3) {
            splashes.push({ x: d.x * width, y: groundY + Math.random() * (height - groundY), t: 0 });
          }
          d.y = -0.1 - Math.random() * 0.2;
          d.x = Math.random() * 1.25;
        }
        const len = 7 + 20 * d.z;
        const x = d.x * width;
        const y = d.y * height;
        ctx.strokeStyle = `rgba(${190 + 60 * flash},${208 + 40 * flash},${232 + 20 * flash},${(0.05 + 0.2 * d.z * d.z) * (1 + flash * 2)})`;
        ctx.lineWidth = 0.4 + d.z * 0.7;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - len * 0.22, y + len);
        ctx.stroke();
      }
      for (let i = splashes.length - 1; i >= 0; i--) {
        const s = splashes[i];
        s.t += dt * 4;
        if (s.t >= 1) {
          splashes.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(200,215,235,${0.22 * (1 - s.t) * (1 + flash)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(s.x, s.y, 1 + s.t * 6, 0.4 + s.t * 1.4, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    };
    raf = requestAnimationFrame(frame);

    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting && !document.hidden));
    io.observe(el);
    const onVis = () => (visible = !document.hidden);
    document.addEventListener("visibilitychange", onVis);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <div ref={wrap} className="storm" role="img" aria-label="A mountain lodge at night in a thunderstorm, one window lit">
      <Scene part="sky" />
      <Scene part="sky" lit />
      <canvas ref={boltCanvas} />
      <Scene part="land" />
      <Scene part="land" lit />
      <div className="storm-mist" />
      <canvas ref={canvas} />
      <div className="storm-vignette" />
    </div>
  );
}
