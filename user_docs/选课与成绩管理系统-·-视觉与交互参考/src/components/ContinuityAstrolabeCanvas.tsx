import React, { useEffect, useRef } from 'react';

export type ContinuityStage = 'hero' | 'login' | 'system';
export type AstrolabeMotif = 'astrolabe' | 'typographic' | 'lattice';
export type SystemPulseMood = 'normal' | 'conflict' | 'core' | 'lab' | 'math' | 'general';

interface ContinuityAstrolabeCanvasProps {
  stage: ContinuityStage;
  motif: AstrolabeMotif;
  isDark: boolean;
  mood: SystemPulseMood;
  weekNumber: number;
  activeLabel?: string;
}

interface Point3D {
  x: number;
  y: number;
  z: number;
  label?: string;
  code?: string;
  ringIndex?: number;
}

const ORBIT_NODES: Array<{ code: string; label: string; ring: number; angle: number }> = [
  { code: 'CS101', label: '数据库原理 · 4.0cr', ring: 0, angle: 0.4 },
  { code: 'CS204', label: '操作系统内核 · 4.0cr', ring: 0, angle: 2.5 },
  { code: 'CS305', label: '综合实验 · ACID', ring: 0, angle: 4.6 },
  { code: 'MA203', label: '概率与数理统计', ring: 1, angle: 1.1 },
  { code: 'CS208', label: '计算机网络体系', ring: 1, angle: 3.2 },
  { code: 'HU108', label: '建筑与空间美学', ring: 1, angle: 5.3 },
  { code: 'B+TREE', label: 'INDEX_SCAN · 0.4ms', ring: 2, angle: 0.8 },
  { code: 'MVCC', label: 'SELECT_FOR_UPDATE', ring: 2, angle: 2.9 },
  { code: 'ASTRO', label: 'ISLAND_PERSIST', ring: 2, angle: 5.0 },
];

const RING_TEXT =
  'CHRONO · RELATIONAL · COURSE · SELECTION · SYSTEM · ASTRO · DJANGO · POSTGRESQL · ';

export const ContinuityAstrolabeCanvas: React.FC<ContinuityAstrolabeCanvasProps> = ({
  stage,
  motif,
  isDark,
  mood,
  weekNumber,
  activeLabel,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Store latest props in ref for smooth 60fps requestAnimationFrame loop without re-initializing
  const stateRef = useRef({
    stage,
    motif,
    isDark,
    mood,
    weekNumber,
    activeLabel,
  });

  useEffect(() => {
    stateRef.current = { stage, motif, isDark, mood, weekNumber, activeLabel };
  }, [stage, motif, isDark, mood, weekNumber, activeLabel]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const handleResize = () => {
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    // Mouse parallax tracking
    const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
    const handleMouseMove = (e: MouseEvent) => {
      mouse.targetX = (e.clientX / Math.max(1, width) - 0.5) * 2;
      mouse.targetY = (e.clientY / Math.max(1, height) - 0.5) * 2;
    };
    window.addEventListener('mousemove', handleMouseMove);

    // Precompute Fibonacci sphere points for the core relational globe
    const numSpherePoints = 84;
    const spherePoints: Point3D[] = [];
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < numSpherePoints; i++) {
      const y = 1 - (i / (numSpherePoints - 1)) * 2;
      const radius = Math.sqrt(1 - y * y);
      const theta = goldenAngle * i;
      const x = Math.cos(theta) * radius;
      const z = Math.sin(theta) * radius;
      spherePoints.push({ x, y, z });
    }

    // Animated spring variables for the continuity object's position, scale, opacity, and rotation
    const anim = {
      cx: width * 0.5,
      cy: height * 0.47,
      scale: 1.08,
      opacity: 1.0,
      rotY: 0,
      rotX: 0.32,
      rotZ: -0.18,
      pulse: 0,
      lastWeek: stateRef.current.weekNumber,
      spinBoost: 0,
    };

    const rotate3D = (p: Point3D, rx: number, ry: number, rz: number) => {
      // Rotate around Y
      const cosY = Math.cos(ry);
      const sinY = Math.sin(ry);
      const x1 = p.x * cosY - p.z * sinY;
      const z1 = p.z * cosY + p.x * sinY;
      const y1 = p.y;

      // Rotate around X
      const cosX = Math.cos(rx);
      const sinX = Math.sin(rx);
      const y2 = y1 * cosX - z1 * sinX;
      const z2 = z1 * cosX + y1 * sinX;
      const x2 = x1;

      // Rotate around Z
      const cosZ = Math.cos(rz);
      const sinZ = Math.sin(rz);
      const x3 = x2 * cosZ - y2 * sinZ;
      const y3 = y2 * cosZ + x2 * sinZ;
      const z3 = z2;

      return { x: x3, y: y3, z: z3 };
    };

    const render = () => {
      const {
        stage: curStage,
        motif: curMotif,
        isDark: dark,
        mood: curMood,
        weekNumber: curWeek,
      } = stateRef.current;

      // Detect week change to trigger a kinetic spin boost
      if (curWeek !== anim.lastWeek) {
        anim.lastWeek = curWeek;
        anim.spinBoost = 0.08;
      }
      anim.spinBoost *= 0.94;

      // Determine target coordinates, scale, and opacity for each of the 3 stages
      let targetCx = width * 0.5;
      let targetCy = height * 0.46;
      let targetScale = Math.min(width, height) * 0.27;
      let targetOpacity = 0.96;

      if (curStage === 'hero') {
        targetCx = width * 0.5;
        targetCy = height * 0.46;
        targetScale = Math.min(width, height) * 0.28;
        targetOpacity = 0.98;
      } else if (curStage === 'login') {
        // Stage 2: Smoothly glides to the left half of the viewport
        targetCx = width >= 1024 ? width * 0.27 : width * 0.5;
        targetCy = width >= 1024 ? height * 0.5 : height * 0.25;
        targetScale =
          width >= 1024
            ? Math.min(width, height) * 0.235
            : Math.min(width, height) * 0.17;
        targetOpacity = width >= 1024 ? 0.95 : 0.35;
      } else if (curStage === 'system') {
        // Stage 3: Smoothly glides to the right side, expands to fill the right background, and lowers opacity
        targetCx = width >= 1024 ? width * 0.76 : width * 0.65;
        targetCy = height * 0.52;
        targetScale = Math.min(width, height) * 0.43;
        targetOpacity = dark ? 0.22 : 0.16;
      }

      // Smooth lerp towards target stage geometry
      const lerpFactor = 0.065;
      anim.cx += (targetCx - anim.cx) * lerpFactor;
      anim.cy += (targetCy - anim.cy) * lerpFactor;
      anim.scale += (targetScale - anim.scale) * lerpFactor;
      anim.opacity += (targetOpacity - anim.opacity) * lerpFactor;

      // Smooth mouse parallax
      mouse.x += (mouse.targetX - mouse.x) * 0.06;
      mouse.y += (mouse.targetY - mouse.y) * 0.06;

      // Advance rotation
      const baseSpeed = curMood === 'conflict' ? 0.012 : 0.0045;
      anim.rotY += baseSpeed + anim.spinBoost;
      anim.pulse += 0.03;

      const rx = anim.rotX + mouse.y * 0.22 + (curWeek - 1) * 0.04;
      const ry = anim.rotY + mouse.x * 0.35;
      const rz = anim.rotZ + mouse.x * 0.08;

      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.globalAlpha = anim.opacity;

      // Select palette based on mood and light/dark theme
      let primaryRgb = dark ? '251, 146, 60' : '154, 52, 18'; // Terracotta #9A3412 / #FB923C
      let secondaryRgb = dark ? '96, 165, 250' : '29, 78, 216'; // Prussian Blue #1D4ED8
      let structuralRgb = dark ? '156, 163, 175' : '87, 83, 78'; // Warm stone

      if (curMood === 'conflict') {
        primaryRgb = '220, 38, 38';
        secondaryRgb = '248, 113, 113';
      } else if (curMood === 'lab') {
        primaryRgb = dark ? '96, 165, 250' : '29, 78, 216';
      } else if (curMood === 'math') {
        primaryRgb = dark ? '74, 222, 128' : '21, 128, 61';
      } else if (curMood === 'general') {
        primaryRgb = dark ? '196, 181, 253' : '109, 40, 217';
      }

      const R = anim.scale;
      const cx = anim.cx;
      const cy = anim.cy;

      // 1. Ambient Radial Halo behind the sphere
      const grad = ctx.createRadialGradient(cx, cy, R * 0.08, cx, cy, R * 1.55);
      grad.addColorStop(0, `rgba(${primaryRgb}, ${dark ? 0.16 : 0.11})`);
      grad.addColorStop(0.55, `rgba(${secondaryRgb}, ${dark ? 0.06 : 0.04})`);
      grad.addColorStop(1, `rgba(${primaryRgb}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.55, 0, Math.PI * 2);
      ctx.fill();

      // 2. Outer Architectural Degree Dial & Tick Marks
      const outerDialR = R * 1.32;
      ctx.strokeStyle = `rgba(${structuralRgb}, 0.22)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, outerDialR, 0, Math.PI * 2);
      ctx.stroke();

      const numTicks = 72;
      for (let i = 0; i < numTicks; i++) {
        const angle = (i / numTicks) * Math.PI * 2 + anim.rotY * 0.25;
        const isMajor = i % 6 === 0;
        const innerTick = outerDialR - (isMajor ? 9 : 4);
        const x1 = cx + Math.cos(angle) * innerTick;
        const y1 = cy + Math.sin(angle) * innerTick;
        const x2 = cx + Math.cos(angle) * outerDialR;
        const y2 = cy + Math.sin(angle) * outerDialR;

        ctx.strokeStyle = isMajor
          ? `rgba(${primaryRgb}, 0.55)`
          : `rgba(${structuralRgb}, 0.25)`;
        ctx.lineWidth = isMajor ? 1.4 : 0.8;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      // 3. Rotating English Editorial Typography Ring (especially prominent in 'typographic' and 'astrolabe' motifs)
      const textRingR = curMotif === 'typographic' ? R * 1.15 : R * 1.39;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-anim.rotY * 0.35);
      ctx.font = `${curMotif === 'typographic' ? '600 13px' : '500 10.5px'} "JetBrains Mono", monospace`;
      ctx.fillStyle = `rgba(${structuralRgb}, ${curMotif === 'typographic' ? 0.78 : 0.52})`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const chars = RING_TEXT.split('');
      const angleStep = (Math.PI * 2) / chars.length;
      for (let i = 0; i < chars.length; i++) {
        const charAngle = i * angleStep;
        ctx.save();
        ctx.rotate(charAngle);
        ctx.translate(0, -textRingR);
        ctx.fillText(chars[i], 0, 0);
        ctx.restore();
      }
      ctx.restore();

      // If motif === 'typographic', add a second counter-rotating inner serif editorial ring
      if (curMotif === 'typographic') {
        const innerText = 'KNOWLEDGE · TOPOLOGY · CURRICULUM · ARCHIVE · ';
        const innerChars = innerText.split('');
        const innerR = R * 0.78;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(anim.rotY * 0.55);
        ctx.font = `600 14px "Noto Serif SC", Georgia, serif`;
        ctx.fillStyle = `rgba(${primaryRgb}, 0.72)`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const step2 = (Math.PI * 2) / innerChars.length;
        for (let i = 0; i < innerChars.length; i++) {
          ctx.save();
          ctx.rotate(i * step2);
          ctx.translate(0, -innerR);
          ctx.fillText(innerChars[i], 0, 0);
          ctx.restore();
        }
        ctx.restore();
      }

      // 4. Draw 3D Latitude & Longitude Wireframe Rings (Astrolabe Armillary Sphere)
      const drawCircle3D = (
        radius: number,
        tiltX: number,
        tiltY: number,
        tiltZ: number,
        colorRgb: string,
        alpha: number,
        dashed = false
      ) => {
        const segments = 64;
        ctx.save();
        if (dashed) ctx.setLineDash([4, 4]);
        ctx.strokeStyle = `rgba(${colorRgb}, ${alpha})`;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        for (let i = 0; i <= segments; i++) {
          const theta = (i / segments) * Math.PI * 2;
          const raw: Point3D = {
            x: Math.cos(theta) * radius,
            y: Math.sin(theta) * radius,
            z: 0,
          };
          const tilted = rotate3D(raw, tiltX, tiltY, tiltZ);
          const world = rotate3D(tilted, rx, ry, rz);
          const perspective = 900 / (900 - world.z * R * 0.8);
          const sx = cx + world.x * R * perspective;
          const sy = cy + world.y * R * perspective;
          if (i === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        }
        ctx.stroke();
        ctx.restore();
      };

      // Meridians and parallels
      drawCircle3D(1.0, 0, 0, 0, primaryRgb, 0.35);
      drawCircle3D(1.0, Math.PI / 2, 0, 0, primaryRgb, 0.35);
      drawCircle3D(1.0, 0, Math.PI / 2, 0, structuralRgb, 0.25);
      drawCircle3D(0.72, Math.PI / 3, Math.PI / 6, 0, secondaryRgb, 0.28, true);

      // Three outer gyroscopic orbital rings
      const ringTilts = [
        { tx: 1.05, ty: 0.35, tz: 0.2, radius: 1.18, rgb: primaryRgb },
        { tx: -0.65, ty: 0.9, tz: -0.4, radius: 1.12, rgb: secondaryRgb },
        { tx: 0.35, ty: -0.8, tz: 0.75, radius: 1.24, rgb: structuralRgb },
      ];

      ringTilts.forEach((rt, idx) => {
        drawCircle3D(
          rt.radius,
          rt.tx + anim.rotY * (idx % 2 === 0 ? 0.2 : -0.15),
          rt.ty,
          rt.tz,
          rt.rgb,
          0.42,
          idx === 2
        );
      });

      // 5. Project 3D Fibonacci Lattice Points & Relational Edges
      const projectedPoints = spherePoints.map((pt) => {
        const pulseScale =
          curMotif === 'lattice'
            ? 0.88 + 0.12 * Math.sin(anim.pulse + pt.x * 3 + pt.y * 3)
            : 0.92;
        const world = rotate3D(
          { x: pt.x * pulseScale, y: pt.y * pulseScale, z: pt.z * pulseScale },
          rx,
          ry,
          rz
        );
        const perspective = 900 / (900 - world.z * R * 0.8);
        return {
          sx: cx + world.x * R * perspective,
          sy: cy + world.y * R * perspective,
          z: world.z,
          perspective,
        };
      });

      // Draw relational edges between nearby vertices on the sphere
      const threshold = R * (curMotif === 'lattice' ? 0.42 : 0.34);
      const thresholdSq = threshold * threshold;
      ctx.lineWidth = 0.75;

      for (let i = 0; i < projectedPoints.length; i++) {
        const p1 = projectedPoints[i];
        if (p1.z < -0.45) continue; // Cull back-facing clutter
        for (let j = i + 1; j < projectedPoints.length; j++) {
          const p2 = projectedPoints[j];
          if (p2.z < -0.45) continue;
          const dx = p1.sx - p2.sx;
          const dy = p1.sy - p2.sy;
          const distSq = dx * dx + dy * dy;
          if (distSq < thresholdSq) {
            const depthAlpha = ((p1.z + p2.z + 2) / 4) * 0.26;
            ctx.strokeStyle = `rgba(${primaryRgb}, ${depthAlpha})`;
            ctx.beginPath();
            ctx.moveTo(p1.sx, p1.sy);
            ctx.lineTo(p2.sx, p2.sy);
            ctx.stroke();
          }
        }
      }

      // Draw vertices
      projectedPoints.forEach((p) => {
        const depthAlpha = Math.max(0.12, (p.z + 1.2) / 2.2);
        const dotR = (p.z > 0.2 ? 2.4 : 1.4) * p.perspective;
        ctx.fillStyle =
          p.z > 0.35
            ? `rgba(${primaryRgb}, ${depthAlpha * 0.9})`
            : `rgba(${structuralRgb}, ${depthAlpha * 0.55})`;
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, dotR, 0, Math.PI * 2);
        ctx.fill();
      });

      // 6. Draw Orbiting Course & Database Entity Nodes along the Gyroscopic Rings
      ORBIT_NODES.forEach((node, idx) => {
        const rt = ringTilts[node.ring];
        const currentAngle =
          node.angle + anim.rotY * (node.ring === 0 ? 1.2 : node.ring === 1 ? -0.95 : 0.75);
        const raw: Point3D = {
          x: Math.cos(currentAngle) * rt.radius,
          y: Math.sin(currentAngle) * rt.radius,
          z: 0,
        };
        const tilted = rotate3D(
          raw,
          rt.tx + anim.rotY * (node.ring % 2 === 0 ? 0.2 : -0.15),
          rt.ty,
          rt.tz
        );
        const world = rotate3D(tilted, rx, ry, rz);
        const perspective = 900 / (900 - world.z * R * 0.8);
        const sx = cx + world.x * R * perspective;
        const sy = cy + world.y * R * perspective;

        const isFront = world.z >= -0.15;
        const nodeAlpha = isFront ? 0.92 : 0.28;

        // Node circle
        ctx.fillStyle = `rgba(${rt.rgb}, ${nodeAlpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, isFront ? 4.2 : 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Outer ring around front nodes
        if (isFront) {
          ctx.strokeStyle = `rgba(${rt.rgb}, 0.45)`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(sx, sy, 8.5, 0, Math.PI * 2);
          ctx.stroke();

          // Callout label for front-facing nodes
          ctx.font = '600 10px "JetBrains Mono", monospace';
          ctx.fillStyle = `rgba(${rt.rgb}, 0.92)`;
          ctx.textAlign = 'left';
          ctx.fillText(node.code, sx + 12, sy - 2);

          if (idx % 2 === 0 || curStage !== 'system') {
            ctx.font = '400 10px "Plus Jakarta Sans", "Noto Sans SC", sans-serif';
            ctx.fillStyle = `rgba(${structuralRgb}, 0.8)`;
            ctx.fillText(node.label, sx + 12, sy + 10);
          }
        }
      });

      // 7. Center Core Nucleus & Axis Crosshair
      ctx.strokeStyle = `rgba(${primaryRgb}, 0.45)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy);
      ctx.lineTo(cx + 14, cy);
      ctx.moveTo(cx, cy - 14);
      ctx.lineTo(cx, cy + 14);
      ctx.stroke();

      ctx.fillStyle = `rgba(${primaryRgb}, 0.85)`;
      ctx.beginPath();
      ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 transition-opacity duration-500 no-print"
    />
  );
};
