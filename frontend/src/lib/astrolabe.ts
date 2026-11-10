/**
 * 贯穿全站的星轨浑天球。
 *
 * 只使用原生 Canvas 2D，不引入动画库。一个页面生命周期内只初始化一次；
 * 配合 Astro 的 transition:persist，登录页到系统内部的跳转不会重建画布。
 */

export type AstrolabeStage = "hero" | "login" | "system" | "hidden";

interface Point3D {
  x: number;
  y: number;
  z: number;
}

interface StageTarget {
  cx: number;
  cy: number;
  scale: number;
  opacity: number;
  speed: number;
  parallax: number;
}

interface Palette {
  primary: string;
  secondary: string;
  structural: string;
}

const NODE_COUNT = 84;
const TICK_COUNT = 72;

const RING_TILTS = [
  { tx: 1.05, ty: 0.35, tz: 0.2, radius: 1.18, kind: "primary" as const },
  { tx: -0.65, ty: 0.9, tz: -0.4, radius: 1.12, kind: "secondary" as const },
  { tx: 0.35, ty: -0.8, tz: 0.75, radius: 1.24, kind: "structural" as const },
];

const ORBIT_NODES = [
  { ring: 0, angle: 0.4 },
  { ring: 0, angle: 2.5 },
  { ring: 0, angle: 4.6 },
  { ring: 1, angle: 1.1 },
  { ring: 1, angle: 3.2 },
  { ring: 1, angle: 5.3 },
  { ring: 2, angle: 0.8 },
  { ring: 2, angle: 2.9 },
  { ring: 2, angle: 5.0 },
];

const STAGES = new Set<AstrolabeStage>(["hero", "login", "system", "hidden"]);

declare global {
  interface Window {
    __astrolabeEngine?: boolean;
  }
}

function isStage(value: unknown): value is AstrolabeStage {
  return typeof value === "string" && STAGES.has(value as AstrolabeStage);
}

function readStage(): AstrolabeStage {
  const raw = document.body?.dataset.astrolabeStage;
  if (raw === "system" || raw === "hidden" || raw === "login") return raw;
  return "hero";
}

function isDark(): boolean {
  return document.documentElement.dataset.theme === "dark";
}

function cssColor(variable: string, fallback: string): string {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(variable).trim();
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(raw);
  if (!match) return fallback;
  let hex = match[1];
  if (hex.length === 3) {
    hex = hex
      .split("")
      .map((char) => char + char)
      .join("");
  }
  return `${parseInt(hex.slice(0, 2), 16)}, ${parseInt(hex.slice(2, 4), 16)}, ${parseInt(hex.slice(4, 6), 16)}`;
}

function createSpherePoints(): Point3D[] {
  const points: Point3D[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let index = 0; index < NODE_COUNT; index += 1) {
    const y = 1 - (index / (NODE_COUNT - 1)) * 2;
    const radius = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * index;
    points.push({
      x: Math.cos(theta) * radius,
      y,
      z: Math.sin(theta) * radius,
    });
  }
  return points;
}

function rotate3D(point: Point3D, rx: number, ry: number, rz: number): Point3D {
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x1 = point.x * cosY - point.z * sinY;
  const z1 = point.z * cosY + point.x * sinY;
  const y1 = point.y;

  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y2 = y1 * cosX - z1 * sinX;
  const z2 = z1 * cosX + y1 * sinX;
  const x2 = x1;

  const cosZ = Math.cos(rz);
  const sinZ = Math.sin(rz);
  return {
    x: x2 * cosZ - y2 * sinZ,
    y: y2 * cosZ + x2 * sinZ,
    z: z2,
  };
}

function startEngine(canvas: HTMLCanvasElement): void {
  const context = canvas.getContext("2d");
  if (!context) return;
  const ctx: CanvasRenderingContext2D = context;

  const state = {
    stage: readStage() as AstrolabeStage,
    dark: isDark(),
    reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    progress: 0,
  };

  const anim = {
    cx: 0,
    cy: 0,
    scale: 0,
    opacity: 0,
    rotY: 0,
    rotX: 0.32,
    rotZ: -0.18,
    pulse: 0,
  };

  const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
  const spherePoints = createSpherePoints();
  const palette: Palette = { primary: "", secondary: "", structural: "" };

  let width = 0;
  let height = 0;
  let rafId = 0;
  let lastTime = 0;
  let running = false;

  function refreshPalette(): void {
    palette.primary = cssColor(
      "--accent",
      state.dark ? "234, 88, 12" : "169, 88, 62",
    );
    palette.secondary = cssColor(
      "--sky",
      state.dark ? "96, 165, 250" : "106, 155, 204",
    );
    palette.structural = cssColor(
      "--muted-2",
      state.dark ? "107, 114, 128" : "138, 134, 124",
    );
  }

  function heroTarget(): StageTarget {
    const w = width;
    const h = height;
    const base = Math.min(w, h);
    return {
      cx: w * 0.5,
      cy: h * 0.47,
      scale: base * 0.3,
      opacity: 1,
      speed: 0.0042,
      parallax: 1,
    };
  }

  function loginTarget(): StageTarget {
    const w = width;
    const h = height;
    const base = Math.min(w, h);
    const wide = w >= 1100;
    return {
      cx: wide ? w * 0.28 : w * 0.5,
      cy: wide ? h * 0.5 : h * 0.27,
      scale: base * (wide ? 0.27 : 0.22),
      opacity: wide ? 0.96 : 0.24,
      speed: 0.0028,
      parallax: wide ? 1 : 0.2,
    };
  }

  function blendTargets(from: StageTarget, to: StageTarget, progress: number): StageTarget {
    const t = Math.max(0, Math.min(1, progress));
    return {
      cx: from.cx + (to.cx - from.cx) * t,
      cy: from.cy + (to.cy - from.cy) * t,
      scale: from.scale + (to.scale - from.scale) * t,
      opacity: from.opacity + (to.opacity - from.opacity) * t,
      speed: from.speed + (to.speed - from.speed) * t,
      parallax: from.parallax + (to.parallax - from.parallax) * t,
    };
  }

  function targetForStage(): StageTarget {
    const w = width;
    const h = height;
    const base = Math.min(w, h);

    if (state.stage === "hero" || state.stage === "login") {
      return blendTargets(heroTarget(), loginTarget(), state.progress);
    }

    if (state.stage === "system") {
      return {
        cx: w * 0.86,
        cy: h * 0.64,
        scale: base * 0.62,
        opacity: state.dark ? 0.34 : 0.27,
        speed: 0.0009,
        parallax: 0.1,
      };
    }

    return {
      cx: w * 0.5,
      cy: h * 0.5,
      scale: base * 0.2,
      opacity: 0,
      speed: 0,
      parallax: 0,
    };
  }

  function resize(): void {
    width = window.innerWidth;
    height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function snapToTarget(): void {
    const target = targetForStage();
    anim.cx = target.cx;
    anim.cy = target.cy;
    anim.scale = target.scale;
    anim.opacity = target.opacity;
  }

  function draw(): void {
    const target = targetForStage();
    const R = anim.scale;
    const cx = anim.cx;
    const cy = anim.cy;

    ctx.clearRect(0, 0, width, height);
    if (anim.opacity <= 0.01 || R <= 0) return;

    const parallax = target.parallax;
    const rx = anim.rotX + mouse.y * 0.12 * parallax;
    const ry = anim.rotY + mouse.x * 0.22 * parallax;
    const rz = anim.rotZ + mouse.x * 0.04 * parallax;

    ctx.save();
    ctx.globalAlpha = anim.opacity;

    // 1. 球体后方的环境光晕
    const halo = ctx.createRadialGradient(cx, cy, R * 0.08, cx, cy, R * 1.55);
    halo.addColorStop(0, `rgba(${palette.primary}, ${state.dark ? 0.16 : 0.11})`);
    halo.addColorStop(0.55, `rgba(${palette.secondary}, ${state.dark ? 0.06 : 0.04})`);
    halo.addColorStop(1, `rgba(${palette.primary}, 0)`);
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.55, 0, Math.PI * 2);
    ctx.fill();

    // 2. 外围刻度环
    const dialRadius = R * 1.32;
    ctx.strokeStyle = `rgba(${palette.structural}, 0.22)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, dialRadius, 0, Math.PI * 2);
    ctx.stroke();

    for (let index = 0; index < TICK_COUNT; index += 1) {
      const angle = (index / TICK_COUNT) * Math.PI * 2 + anim.rotY * 0.25;
      const major = index % 6 === 0;
      const inner = dialRadius - (major ? 9 : 4);
      ctx.strokeStyle = major
        ? `rgba(${palette.primary}, 0.55)`
        : `rgba(${palette.structural}, 0.25)`;
      ctx.lineWidth = major ? 1.4 : 0.8;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
      ctx.lineTo(cx + Math.cos(angle) * dialRadius, cy + Math.sin(angle) * dialRadius);
      ctx.stroke();
    }

    // 3. 三维经纬线与三条陀螺环
    const drawCircle3D = (
      radius: number,
      tiltX: number,
      tiltY: number,
      tiltZ: number,
      color: string,
      alpha: number,
      dashed = false,
    ): void => {
      const segments = 64;
      ctx.save();
      if (dashed) ctx.setLineDash([4, 4]);
      ctx.strokeStyle = `rgba(${color}, ${alpha})`;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      for (let index = 0; index <= segments; index += 1) {
        const theta = (index / segments) * Math.PI * 2;
        const raw = {
          x: Math.cos(theta) * radius,
          y: Math.sin(theta) * radius,
          z: 0,
        };
        const tilted = rotate3D(raw, tiltX, tiltY, tiltZ);
        const world = rotate3D(tilted, rx, ry, rz);
        const perspective = 900 / (900 - world.z * R * 0.8);
        const sx = cx + world.x * R * perspective;
        const sy = cy + world.y * R * perspective;
        if (index === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      ctx.restore();
    };

    drawCircle3D(1, 0, 0, 0, palette.primary, 0.35);
    drawCircle3D(1, Math.PI / 2, 0, 0, palette.primary, 0.35);
    drawCircle3D(1, 0, Math.PI / 2, 0, palette.structural, 0.25);
    drawCircle3D(0.72, Math.PI / 3, Math.PI / 6, 0, palette.secondary, 0.28, true);

    RING_TILTS.forEach((ring, index) => {
      const color =
        ring.kind === "primary"
          ? palette.primary
          : ring.kind === "secondary"
            ? palette.secondary
            : palette.structural;
      drawCircle3D(
        ring.radius,
        ring.tx + anim.rotY * (index % 2 === 0 ? 0.2 : -0.15),
        ring.ty,
        ring.tz,
        color,
        0.42,
        index === 2,
      );
    });

    // 4. 斐波那契球面点与关系连线
    const projected = spherePoints.map((point) => {
      const breathe = 0.94 + 0.06 * Math.sin(anim.pulse + point.x * 2 + point.y * 2);
      const world = rotate3D(
        { x: point.x * breathe, y: point.y * breathe, z: point.z * breathe },
        rx,
        ry,
        rz,
      );
      const perspective = 900 / (900 - world.z * R * 0.8);
      return {
        sx: cx + world.x * R * perspective,
        sy: cy + world.y * R * perspective,
        z: world.z,
        perspective,
      };
    });

    const threshold = R * 0.34;
    const thresholdSq = threshold * threshold;
    ctx.lineWidth = 0.75;

    for (let first = 0; first < projected.length; first += 1) {
      const a = projected[first];
      if (a.z < -0.45) continue;
      for (let second = first + 1; second < projected.length; second += 1) {
        const b = projected[second];
        if (b.z < -0.45) continue;
        const dx = a.sx - b.sx;
        const dy = a.sy - b.sy;
        if (dx * dx + dy * dy >= thresholdSq) continue;
        const alpha = ((a.z + b.z + 2) / 4) * 0.26;
        ctx.strokeStyle = `rgba(${palette.primary}, ${alpha})`;
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
      }
    }

    projected.forEach((point) => {
      const alpha = Math.max(0.12, (point.z + 1.2) / 2.2);
      const dotRadius = (point.z > 0.2 ? 2.4 : 1.4) * point.perspective;
      ctx.fillStyle =
        point.z > 0.35
          ? `rgba(${palette.primary}, ${alpha * 0.9})`
          : `rgba(${palette.structural}, ${alpha * 0.55})`;
      ctx.beginPath();
      ctx.arc(point.sx, point.sy, dotRadius, 0, Math.PI * 2);
      ctx.fill();
    });

    // 5. 陀螺环上的抽象几何节点（无文字）
    ORBIT_NODES.forEach((node) => {
      const ring = RING_TILTS[node.ring];
      const color =
        ring.kind === "primary"
          ? palette.primary
          : ring.kind === "secondary"
            ? palette.secondary
            : palette.structural;
      const angle =
        node.angle + anim.rotY * (node.ring === 0 ? 1.2 : node.ring === 1 ? -0.95 : 0.75);
      const raw = {
        x: Math.cos(angle) * ring.radius,
        y: Math.sin(angle) * ring.radius,
        z: 0,
      };
      const tilted = rotate3D(
        raw,
        ring.tx + anim.rotY * (node.ring % 2 === 0 ? 0.2 : -0.15),
        ring.ty,
        ring.tz,
      );
      const world = rotate3D(tilted, rx, ry, rz);
      const perspective = 900 / (900 - world.z * R * 0.8);
      const sx = cx + world.x * R * perspective;
      const sy = cy + world.y * R * perspective;
      const front = world.z >= -0.15;

      ctx.fillStyle = `rgba(${color}, ${front ? 0.92 : 0.28})`;
      ctx.beginPath();
      ctx.arc(sx, sy, front ? 4.2 : 2.5, 0, Math.PI * 2);
      ctx.fill();

      if (front) {
        ctx.strokeStyle = `rgba(${color}, 0.45)`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(sx, sy, 8.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    });

    // 6. 中心轴与核心光点
    ctx.strokeStyle = `rgba(${palette.primary}, 0.45)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy);
    ctx.lineTo(cx + 14, cy);
    ctx.moveTo(cx, cy - 14);
    ctx.lineTo(cx, cy + 14);
    ctx.stroke();

    ctx.fillStyle = `rgba(${palette.primary}, 0.85)`;
    ctx.beginPath();
    ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function frame(now: number): void {
    if (!running) return;
    const delta = Math.min(48, now - lastTime || 16.667);
    lastTime = now;
    const dt = delta / 16.667;
    const ease = 1 - Math.pow(1 - 0.065, dt);
    const target = targetForStage();

    anim.cx += (target.cx - anim.cx) * ease;
    anim.cy += (target.cy - anim.cy) * ease;
    anim.scale += (target.scale - anim.scale) * ease;
    anim.opacity += (target.opacity - anim.opacity) * ease;

    const mouseEase = 1 - Math.pow(1 - 0.08, dt);
    mouse.x += (mouse.targetX - mouse.x) * mouseEase;
    mouse.y += (mouse.targetY - mouse.y) * mouseEase;

    anim.rotY += target.speed * dt;
    anim.pulse += 0.03 * dt;

    draw();
    rafId = requestAnimationFrame(frame);
  }

  function start(): void {
    if (running || state.reduced) return;
    running = true;
    lastTime = performance.now();
    rafId = requestAnimationFrame(frame);
  }

  function stop(): void {
    running = false;
    cancelAnimationFrame(rafId);
  }

  function renderStatic(): void {
    snapToTarget();
    draw();
  }

  function syncPage(): void {
    state.stage = readStage();
    state.dark = isDark();
    state.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (state.stage === "hero" || state.stage === "login") {
      state.progress = 0;
    }
    refreshPalette();
    resize();
    if (state.reduced) {
      stop();
      renderStatic();
    } else {
      start();
    }
  }

  window.addEventListener("astrolabe:stage", (event) => {
    const detail = (event as CustomEvent<unknown>).detail;
    if (!isStage(detail)) return;
    state.stage = detail;
    if (state.reduced) renderStatic();
  });

  window.addEventListener("astrolabe:progress", (event) => {
    const value = Number((event as CustomEvent<unknown>).detail);
    if (!Number.isFinite(value)) return;
    state.progress = Math.max(0, Math.min(1, value));
    if (state.reduced) renderStatic();
  });

  window.addEventListener("resize", () => {
    resize();
    if (state.reduced) renderStatic();
  });

  window.addEventListener("pointermove", (event) => {
    mouse.targetX = (event.clientX / Math.max(1, width) - 0.5) * 2;
    mouse.targetY = (event.clientY / Math.max(1, height) - 0.5) * 2;
  });

  document.addEventListener("astro:page-load", syncPage);

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else if (!state.reduced) start();
  });

  new MutationObserver(() => {
    const nextDark = isDark();
    if (nextDark === state.dark) return;
    state.dark = nextDark;
    refreshPalette();
    if (state.reduced) renderStatic();
  }).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", () => {
    state.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (state.reduced) {
      stop();
      renderStatic();
    } else {
      start();
    }
  });

  syncPage();
}

export function initAstrolabe(): void {
  if (window.__astrolabeEngine) return;

  const host = document.querySelector<HTMLElement>("[data-astrolabe]");
  const canvas = host?.querySelector<HTMLCanvasElement>("canvas");
  if (!host || !canvas) return;

  window.__astrolabeEngine = true;
  startEngine(canvas);
}
