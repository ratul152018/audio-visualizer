/**
 * ExtraModes — 25 Additional High-FPS Audio + Hand-Reactive Visual Modes
 * All rendered cleanly on the opaque Canvas 2D context at 60-90 FPS.
 */

export const ALL_MODES = [
  { id: 'orbital',       label: 'Sonic Reactor' },
  { id: 'bars',          label: 'Neon Spectrum' },
  { id: 'wave',          label: 'Liquid Waves' },
  { id: 'tunnel',        label: 'Hyperspace' },
  { id: 'cosmos',        label: 'Beat Galaxy' },
  // 25 Brand-New Modes
  { id: 'matrix',        label: 'Audio Matrix' },
  { id: 'kaleido',       label: 'Kaleidoscope' },
  { id: 'dna',           label: 'Sonic DNA' },
  { id: 'lightning',     label: 'Tesla Arcs' },
  { id: 'blackhole',     label: 'Event Horizon' },
  { id: 'fireworks',     label: 'Beat Fireworks' },
  { id: 'radar',         label: 'Sonar Sweep' },
  { id: 'grid3d',        label: 'Synthwave Grid' },
  { id: 'rings',         label: 'Pulse Ripples' },
  { id: 'spiro',         label: 'Quantum Spiro' },
  { id: 'wings',         label: 'Sonic Wings' },
  { id: 'vortex',        label: 'Spiral Vortex' },
  { id: 'hexgrid',       label: 'Cyber Hex' },
  { id: 'prism',         label: 'Laser Prism' },
  { id: 'aurora',        label: 'Northern Lights' },
  { id: 'ekg',           label: 'EKG Pulse' },
  { id: 'starfield',     label: 'Warp Stars' },
  { id: 'globe3d',       label: 'Audio Globe' },
  { id: 'cube3d',        label: 'Bass Tesseract' },
  { id: 'pendulum',      label: 'Wave Pendulum' },
  { id: 'flame',         label: 'Plasma Flame' },
  { id: 'neural',        label: 'Neural Web' },
  { id: 'vinyl',         label: 'Holo Vinyl' },
  { id: 'eye',           label: 'Cyber Eye' },
  { id: 'mobius',        label: 'Mobius Loop' },
  { id: 'floral',        label: 'Floral Bloom' },
  { id: 'sakura',        label: 'Sakura Drift' },
  { id: 'rosemandala',   label: 'Rose Mandala' },
  { id: 'vines',         label: 'Vine Garden' },
  { id: 'wordimpact',    label: 'Word Impact' }
];

export class ExtraModeRenderer {
  constructor() {
    // Persistent lightweight pools for stateful modes
    this.matrixDrops = new Float32Array(64);
    for (let i = 0; i < 64; i++) this.matrixDrops[i] = Math.random();

    this.fireworks = [];

    this.stars = [];
    for (let i = 0; i < 180; i++) {
      this.stars.push({
        x: (Math.random() - 0.5) * 2,
        y: (Math.random() - 0.5) * 2,
        z: Math.random()
      });
    }

    this.neuralNodes = [];
    for (let i = 0; i < 48; i++) {
      this.neuralNodes.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.08,
        vy: (Math.random() - 0.5) * 0.08,
        band: i % 64
      });
    }

    this.ripples = [];
    this.gridScroll = 0;

    // Drifting glowing blossom petals for Sakura Drift & Floral Bloom
    // Drifting glowing blossom petals for Sakura Drift
    this.petals = [];
    for (let i = 0; i < 85; i++) {
      this.petals.push({
        x: Math.random(),
        y: Math.random(),
        vx: 0.04 + Math.random() * 0.09,
        vy: 0.03 + Math.random() * 0.07,
        rot: Math.random() * Math.PI * 2,
        rotSpd: (Math.random() - 0.5) * 3.2,
        size: 7 + Math.random() * 11,
        band: i % 64,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  render(mode, ctx, dt, time, w, h, cx, cy, scale, pal, audio, forces, wordSnap = null) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    switch (mode) {
      case 'matrix':    this._matrix(ctx, dt, w, h, pal, audio, forces); break;
      case 'kaleido':   this._kaleido(ctx, time, w, h, cx, cy, scale, pal, audio); break;
      case 'dna':       this._dna(ctx, time, w, h, cy, pal, audio, forces); break;
      case 'lightning': this._lightning(ctx, time, w, h, cx, cy, pal, audio, forces); break;
      case 'blackhole': this._blackhole(ctx, time, w, h, cx, cy, scale, pal, audio); break;
      case 'fireworks': this._fireworks(ctx, dt, w, h, pal, audio, forces); break;
      case 'radar':     this._radar(ctx, time, w, h, cx, cy, scale, pal, audio); break;
      case 'grid3d':    this._grid3d(ctx, dt, time, w, h, pal, audio); break;
      case 'rings':     this._rings(ctx, dt, w, h, cx, cy, pal, audio, forces); break;
      case 'spiro':     this._spiro(ctx, time, w, h, cx, cy, scale, pal, audio); break;
      case 'wings':     this._wings(ctx, time, w, h, cx, cy, scale, pal, audio); break;
      case 'vortex':    this._vortex(ctx, time, w, h, cx, cy, scale, pal, audio); break;
      case 'hexgrid':   this._hexgrid(ctx, time, w, h, pal, audio, forces); break;
      case 'prism':     this._prism(ctx, time, w, h, cx, cy, scale, pal, audio, forces); break;
      case 'aurora':    this._aurora(ctx, time, w, h, pal, audio, forces); break;
      case 'ekg':       this._ekg(ctx, time, w, h, pal, audio); break;
      case 'starfield': this._starfield(ctx, dt, w, h, cx, cy, pal, audio, forces); break;
      case 'globe3d':   this._globe3d(ctx, time, w, h, cx, cy, scale, pal, audio, forces); break;
      case 'cube3d':    this._cube3d(ctx, time, w, h, cx, cy, scale, pal, audio, forces); break;
      case 'pendulum':  this._pendulum(ctx, time, w, h, pal, audio); break;
      case 'flame':     this._flame(ctx, time, w, h, pal, audio, forces); break;
      case 'neural':    this._neural(ctx, dt, w, h, pal, audio, forces); break;
      case 'vinyl':     this._vinyl(ctx, time, w, h, cx, cy, scale, pal, audio); break;
      case 'eye':       this._eye(ctx, time, w, h, cx, cy, scale, pal, audio, forces); break;
      case 'mobius':    this._mobius(ctx, time, w, h, cx, cy, scale, pal, audio); break;
      case 'floral':     this._floral(ctx, dt, time, w, h, cx, cy, scale, pal, audio, forces); break;
      case 'sakura':     this._sakura(ctx, dt, time, w, h, pal, audio, forces); break;
      case 'rosemandala':this._roseMandala(ctx, time, w, h, cx, cy, scale, pal, audio); break;
      case 'vines':       this._vines(ctx, time, w, h, pal, audio, forces); break;
      case 'wordimpact':  this._wordImpactHorizon(ctx, w, h, pal, audio); break;
      default: break;
    }

    ctx.restore();
  }

  // 6. Audio Matrix — Falling cyber columns surged by frequency bands
  _matrix(ctx, dt, w, h, pal, audio, forces) {
    const cols = 64;
    const colW = w / cols;
    for (let i = 0; i < cols; i++) {
      const val = audio.bars[i];
      const speed = 0.22 + val * 1.45 + audio.beat * 0.4;
      this.matrixDrops[i] = (this.matrixDrops[i] + dt * speed) % 1.25;
      const headY = this.matrixDrops[i] * h;
      const x = i * colW + colW * 0.5;
      const tailLen = 50 + val * h * 0.42;

      let boost = 0;
      for (const f of forces) {
        if (Math.abs(x - f.x) < 120) boost = 0.4;
      }

      ctx.strokeStyle = val > 0.6 ? pal.accent : pal.primary;
      ctx.globalAlpha = 0.25 + val * 0.7 + boost;
      ctx.lineWidth = Math.max(2, colW * 0.34);
      ctx.beginPath();
      ctx.moveTo(x, headY - tailLen);
      ctx.lineTo(x, headY);
      ctx.stroke();

      // Bright falling head block
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.7 + val * 0.3;
      ctx.fillRect((x - colW * 0.22) | 0, headY | 0, Math.max(3, (colW * 0.44) | 0), 6);
    }
    ctx.globalAlpha = 1;
  }

  // 7. Kaleidoscope — 8-way mirrored sacred geometry mandala
  _kaleido(ctx, time, w, h, cx, cy, scale, pal, audio) {
    const minDim = Math.min(w, h) * 0.44 * scale;
    const folds = 8;
    const wave = audio.wave;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(time * 0.18 + audio.bass * 0.25);

    for (let k = 0; k < folds; k++) {
      ctx.save();
      ctx.rotate((k / folds) * Math.PI * 2);
      ctx.strokeStyle = k % 2 === 0 ? pal.primary : pal.accent;
      ctx.lineWidth = 1.8 + audio.beat * 1.5;

      ctx.beginPath();
      for (let i = 0; i < 32; i++) {
        const u = i / 31;
        const r = (0.12 + u * 0.88) * minDim * (0.8 + audio.bars[i * 2] * 0.55);
        const ang = wave[i * 4] * 0.45 + Math.sin(u * 6 + time * 2) * 0.2;
        const px = Math.cos(ang) * r;
        const py = Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // 8. Sonic DNA — Horizontal rotating glowing double helix
  _dna(ctx, time, w, h, cy, pal, audio, forces) {
    const pts = 48;
    const padX = w * 0.06;
    const spanW = w - padX * 2;
    const amp = h * 0.22;

    for (let i = 0; i < pts; i++) {
      const u = i / (pts - 1);
      const x = padX + u * spanW;
      const bVal = audio.bars[Math.min(63, Math.floor(u * 64))];
      const ang = u * Math.PI * 4.5 + time * (2.0 + audio.bass * 2.2);
      const spread = amp * (0.55 + bVal * 0.95);

      let offset = 0;
      for (const f of forces) {
        const d = Math.abs(x - f.x);
        if (d < 180) offset += (f.y - cy) * (1 - d / 180) * 0.35;
      }

      const y1 = cy + offset + Math.sin(ang) * spread;
      const y2 = cy + offset + Math.sin(ang + Math.PI) * spread;
      const z1 = Math.cos(ang);

      // Glowing rung
      ctx.strokeStyle = `rgba(${pal.rgb}, ${0.22 + bVal * 0.7})`;
      ctx.lineWidth = 1.5 + bVal * 2.5;
      ctx.beginPath();
      ctx.moveTo(x, y1);
      ctx.lineTo(x, y2);
      ctx.stroke();

      // Strand nodes
      const r1 = 3 + (z1 + 1) * 2.5 + bVal * 4;
      const r2 = 3 + (1 - z1) * 2.5 + bVal * 4;
      ctx.fillStyle = pal.primary;
      ctx.beginPath(); ctx.arc(x, y1, r1, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = pal.accent;
      ctx.beginPath(); ctx.arc(x, y2, r2, 0, Math.PI * 2); ctx.fill();
    }
  }

  // 9. Tesla Arcs — High-voltage crackling music lightning bolts
  _lightning(ctx, time, w, h, cx, cy, pal, audio, forces) {
    const bolts = 6 + Math.floor(audio.bass * 6);
    const reach = Math.min(w, h) * (0.28 + audio.energy * 0.55);

    const drawBolt = (x0, y0, x1, y1, color, width) => {
      const segs = 12;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      for (let s = 1; s < segs; s++) {
        const u = s / segs;
        const j = (22 + audio.highs * 55) * Math.sin(u * Math.PI);
        const mx = x0 + (x1 - x0) * u + (Math.random() - 0.5) * j;
        const my = y0 + (y1 - y0) * u + (Math.random() - 0.5) * j;
        ctx.lineTo(mx, my);
      }
      ctx.lineTo(x1, y1);
      ctx.stroke();
    };

    // Radial plasma bolts
    for (let i = 0; i < bolts; i++) {
      const ang = (i / bolts) * Math.PI * 2 + time * 0.9 + (Math.random() - 0.5) * 0.3;
      const bVal = audio.bars[(i * 5) % 64];
      const len = reach * (0.45 + bVal * 1.0);
      const tx = cx + Math.cos(ang) * len;
      const ty = cy + Math.sin(ang) * len;
      drawBolt(cx, cy, tx, ty, i % 2 === 0 ? pal.primary : pal.accent, 1.4 + bVal * 2.4);
      if (audio.beat > 0.35) {
        drawBolt(cx, cy, tx, ty, '#ffffff', 0.9);
      }
    }

    // Arc directly to your hand!
    for (const f of forces) {
      drawBolt(cx, cy, f.x, f.y, '#ffffff', 2.4 + audio.bass * 2.5);
      drawBolt(cx, cy, f.x, f.y, pal.accent, 4.5);
    }
  }

  // 10. Event Horizon — Black hole singularity + blazing accretion disk
  _blackhole(ctx, time, w, h, cx, cy, scale, pal, audio) {
    const r = Math.min(w, h) * 0.14 * scale * (1 + audio.subBass * 0.25);

    // Spinning accretion disk arcs
    for (let i = 0; i < 36; i++) {
      const val = audio.bars[i];
      const dist = r * (1.2 + (i / 36) * 2.2);
      const ang = time * (1.8 - (i / 36) * 1.2) + i * 0.5;
      const arcLen = 0.4 + val * 1.4;
      ctx.strokeStyle = i < 12 ? '#ffffff' : (i % 2 === 0 ? pal.primary : pal.accent);
      ctx.globalAlpha = 0.2 + val * 0.8;
      ctx.lineWidth = 1.5 + val * 4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, dist, dist * 0.38, -0.25, ang, ang + arcLen);
      ctx.stroke();
    }

    // Lensing halo ring
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2.5 + audio.beat * 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.08, 0, Math.PI * 2);
    ctx.stroke();

    // Pure pitch-black event horizon void in the center
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  // 11. Beat Fireworks — Musical shells bursting into shimmering sparks
  _fireworks(ctx, dt, w, h, pal, audio, forces) {
    if ((audio.isBeatFrame && audio.beat > 0.3) || (this.fireworks.length < 2 && Math.random() < dt * 1.6)) {
      const fx = forces.length > 0 && Math.random() < 0.45 ? forces[0].x : w * (0.15 + Math.random() * 0.7);
      const fy = forces.length > 0 && Math.random() < 0.45 ? forces[0].y : h * (0.15 + Math.random() * 0.55);
      const sparks = [];
      const n = 28 + Math.floor(audio.energy * 24);
      const col = Math.random() < 0.5 ? pal.primary : pal.accent;
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2 + (Math.random() - 0.5) * 0.15;
        const spd = (120 + Math.random() * 240) * (0.7 + audio.bass * 0.8);
        sparks.push({ x: fx, y: fy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd });
      }
      this.fireworks.push({ sparks, life: 1.0, col });
    }

    for (let i = this.fireworks.length - 1; i >= 0; i--) {
      const fw = this.fireworks[i];
      fw.life -= dt * 0.95;
      if (fw.life <= 0) {
        this.fireworks.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = fw.col;
      ctx.globalAlpha = fw.life;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      for (const s of fw.sparks) {
        const px = s.x, py = s.y;
        s.vx *= 0.96;
        s.vy = s.vy * 0.96 + 140 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        ctx.moveTo(px, py);
        ctx.lineTo(s.x, s.y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // 12. Sonar Sweep — Sci-fi rotating tactical audio radar
  _radar(ctx, time, w, h, cx, cy, scale, pal, audio) {
    const maxR = Math.min(w, h) * 0.42 * scale;
    const sweep = (time * (1.6 + audio.bass * 1.5)) % (Math.PI * 2);

    ctx.strokeStyle = `rgba(${pal.rgb}, 0.25)`;
    ctx.lineWidth = 1.2;
    for (let k = 1; k <= 4; k++) {
      ctx.beginPath();
      ctx.arc(cx, cy, (maxR * k) / 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Sweeping beam wedge
    ctx.fillStyle = `rgba(${pal.rgb}, 0.16)`;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, maxR, sweep - 0.35, sweep);
    ctx.closePath();
    ctx.fill();

    // Frequency blips around the polar radar
    for (let i = 0; i < 64; i++) {
      const val = audio.bars[i];
      if (val < 0.08) continue;
      const ang = (i / 64) * Math.PI * 2;
      const dist = maxR * (0.18 + val * 0.8);
      const bx = cx + Math.cos(ang) * dist;
      const by = cy + Math.sin(ang) * dist;
      ctx.fillStyle = val > 0.65 ? '#ffffff' : pal.primary;
      ctx.beginPath();
      ctx.arc(bx, by, 2.5 + val * 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 13. Synthwave Grid — 80s 3D perspective scrolling floor + bass sunset sun
  _grid3d(ctx, dt, time, w, h, pal, audio) {
    const horizonY = h * 0.46;
    const cx = w * 0.5;
    this.gridScroll = (this.gridScroll + dt * (0.9 + audio.bass * 2.2)) % 1;

    // Glowing bass-pulsing retro sun
    const sunR = Math.min(w, h) * 0.18 * (1 + audio.subBass * 0.22);
    ctx.fillStyle = `rgba(${pal.rgb}, 0.22)`;
    ctx.beginPath();
    ctx.arc(cx, horizonY - sunR * 0.35, sunR, Math.PI, 0);
    ctx.fill();
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(cx, horizonY - sunR * 0.35, sunR, Math.PI, 0);
    ctx.stroke();

    // Mountain silhouette bars on the horizon
    ctx.strokeStyle = pal.primary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 64; i++) {
      const x = (i / 63) * w;
      const edgeFade = Math.sin((i / 63) * Math.PI);
      const y = horizonY - audio.bars[i] * h * 0.22 * edgeFade;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Perspective vertical grid lines
    ctx.strokeStyle = `rgba(${pal.rgb}, 0.45)`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let c = -10; c <= 10; c++) {
      ctx.moveTo(cx + c * (w * 0.045), horizonY);
      ctx.lineTo(cx + c * (w * 0.26), h);
    }
    // Perspective horizontal scrolling lines
    for (let r = 0; r < 14; r++) {
      const t = (r + this.gridScroll) / 14;
      const y = horizonY + t * t * (h - horizonY);
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
    }
    ctx.stroke();
  }

  // 14. Pulse Ripples — Concentric liquid-light rings from beats & hands
  _rings(ctx, dt, w, h, cx, cy, pal, audio, forces) {
    if (audio.isBeatFrame || Math.random() < dt * (1.2 + audio.energy * 3)) {
      const rx = forces.length > 0 ? forces[0].x : cx + (Math.random() - 0.5) * w * 0.3;
      const ry = forces.length > 0 ? forces[0].y : cy + (Math.random() - 0.5) * h * 0.3;
      this.ripples.push({ x: rx, y: ry, r: 10, maxR: Math.max(w, h) * 0.65, col: Math.random() < 0.5 ? pal.primary : pal.accent });
    }
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i];
      rp.r += dt * (280 + audio.bass * 380);
      const alpha = Math.max(0, 1 - rp.r / rp.maxR);
      if (alpha <= 0) { this.ripples.splice(i, 1); continue; }
      ctx.strokeStyle = rp.col;
      ctx.globalAlpha = alpha * 0.85;
      ctx.lineWidth = 1.5 + alpha * 4;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // 15. Quantum Spiro — Hypnotic Lissajous / Spirograph audio laser curves
  _spiro(ctx, time, w, h, cx, cy, scale, pal, audio) {
    const rad = Math.min(w, h) * 0.36 * scale;
    const fA = 3 + Math.floor(audio.mids * 3);
    const fB = 4 + Math.floor(audio.highs * 3);

    for (let layer = 0; layer < 2; layer++) {
      ctx.strokeStyle = layer === 0 ? pal.primary : pal.accent;
      ctx.lineWidth = layer === 0 ? 2.2 : 1.5;
      ctx.beginPath();
      const steps = 180;
      for (let i = 0; i <= steps; i++) {
        const u = (i / steps) * Math.PI * 2;
        const mod = 0.65 + audio.bars[i % 64] * 0.55;
        const x = cx + Math.sin(u * fA + time * 1.4 + layer) * rad * mod;
        const y = cy + Math.cos(u * fB - time * 1.1) * rad * 0.85 * mod;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  // 16. Sonic Wings — Symmetric flapping phoenix frequency wings
  _wings(ctx, time, w, h, cx, cy, scale, pal, audio) {
    const flap = Math.sin(time * 3.5) * 0.14 + audio.bass * 0.35;
    const wingSpan = Math.min(w * 0.44, h * 0.55) * scale;

    for (const side of [-1, 1]) {
      for (let i = 0; i < 32; i++) {
        const u = i / 31;
        const val = audio.bars[i * 2];
        const ang = (-0.7 + u * 1.55) + flap * (1 - u * 0.4);
        const len = wingSpan * (0.35 + Math.sin(u * Math.PI) * 0.65) * (0.65 + val * 0.85);
        const sx = cx + side * 18;
        const sy = cy + (u - 0.5) * 70;
        const ex = sx + side * Math.cos(ang) * len;
        const ey = sy + Math.sin(ang) * len;

        ctx.strokeStyle = val > 0.6 ? pal.accent : pal.primary;
        ctx.lineWidth = 1.6 + val * 3.2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
    }
  }

  // 17. Spiral Vortex — 4-arm spinning audio star spiral
  _vortex(ctx, time, w, h, cx, cy, scale, pal, audio) {
    const maxR = Math.min(w, h) * 0.46 * scale;
    const arms = 4;
    for (let arm = 0; arm < arms; arm++) {
      ctx.strokeStyle = arm % 2 === 0 ? pal.primary : pal.accent;
      ctx.lineWidth = 2.0 + audio.beat * 2;
      ctx.beginPath();
      for (let i = 0; i < 64; i++) {
        const u = i / 63;
        const val = audio.bars[i];
        const ang = (arm / arms) * Math.PI * 2 + u * 5.2 + time * (1.2 + audio.bass * 1.8);
        const r = u * maxR * (0.7 + val * 0.6);
        const px = cx + Math.cos(ang) * r;
        const py = cy + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  }

  // 18. Cyber Hex — Fullscreen glowing reactive honeycomb grid
  _hexgrid(ctx, time, w, h, pal, audio, forces) {
    const r = 34;
    const dx = r * 1.732;
    const dy = r * 1.5;
    let idx = 0;

    for (let y = r; y < h + r; y += dy) {
      const rowOffset = (Math.floor(y / dy) % 2) * (dx * 0.5);
      for (let x = rowOffset; x < w + dx; x += dx) {
        const bVal = audio.bars[(idx++) % 64];
        let handGlow = 0;
        for (const f of forces) {
          const d = Math.hypot(x - f.x, y - f.y);
          if (d < 180) handGlow = Math.max(handGlow, 1 - d / 180);
        }
        const glow = Math.min(1, bVal * 0.85 + handGlow);
        if (glow < 0.16) continue;

        ctx.strokeStyle = glow > 0.65 ? pal.accent : pal.primary;
        ctx.globalAlpha = glow * 0.85;
        ctx.lineWidth = 1.2 + glow * 2.0;
        const hr = r * (0.45 + glow * 0.5);
        ctx.beginPath();
        for (let s = 0; s < 6; s++) {
          const a = (s / 6) * Math.PI * 2 + Math.PI / 6;
          const px = x + Math.cos(a) * hr;
          const py = y + Math.sin(a) * hr;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  // 19. Laser Prism — Concert stage laser beams sweeping from a rotating crystal
  _prism(ctx, time, w, h, cx, cy, scale, pal, audio, forces) {
    const beams = 16;
    const maxLen = Math.hypot(w, h);
    const ox = forces.length > 0 ? cx * 0.7 + forces[0].x * 0.3 : cx;
    const oy = forces.length > 0 ? cy * 0.7 + forces[0].y * 0.3 : cy;

    for (let i = 0; i < beams; i++) {
      const val = audio.bars[(i * 4) % 64];
      const ang = (i / beams) * Math.PI * 2 + Math.sin(time * 0.9 + i * 0.3) * 0.5 + time * 0.25;
      ctx.strokeStyle = i % 3 === 0 ? '#ffffff' : (i % 2 === 0 ? pal.primary : pal.accent);
      ctx.globalAlpha = 0.12 + val * 0.65;
      ctx.lineWidth = 1.5 + val * 9;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + Math.cos(ang) * maxLen, oy + Math.sin(ang) * maxLen);
      ctx.stroke();
    }

    // Center crystal triangle
    ctx.globalAlpha = 0.95;
    const pr = 36 * scale * (1 + audio.beat * 0.35);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + time * 0.8;
      const px = ox + Math.cos(a) * pr;
      const py = oy + Math.sin(a) * pr;
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // 20. Northern Lights — Shimmering aurora curtains across the sky
  _aurora(ctx, time, w, h, pal, audio, forces) {
    const ribbons = 3;
    for (let r = 0; r < ribbons; r++) {
      const baseY = h * (0.28 + r * 0.2);
      for (let i = 0; i < 64; i++) {
        const u = i / 63;
        const x = u * w;
        const val = audio.bars[i];
        let y = baseY + Math.sin(u * 5 + time * (0.9 + r * 0.4) + r) * h * 0.1;
        for (const f of forces) {
          const d = Math.abs(x - f.x);
          if (d < 180) y += (f.y - y) * (1 - d / 180) * 0.3;
        }
        const curtainH = 35 + val * h * 0.32;
        ctx.strokeStyle = r === 1 ? pal.accent : pal.primary;
        ctx.globalAlpha = 0.14 + val * 0.55;
        ctx.lineWidth = Math.max(4, (w / 64) * 0.9);
        ctx.beginPath();
        ctx.moveTo(x, y - curtainH * 0.5);
        ctx.lineTo(x, y + curtainH * 0.5);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  // 21. EKG Pulse — Cyber neon cardiogram waveform
  _ekg(ctx, time, w, h, pal, audio) {
    const cy = h * 0.5;
    // Subtle oscilloscope crosshair grid
    ctx.strokeStyle = `rgba(${pal.rgb}, 0.12)`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, cy); ctx.lineTo(w, cy);
    for (let x = 0; x < w; x += 64) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
    ctx.stroke();

    // High-contrast EKG trace
    const wave = audio.wave;
    ctx.strokeStyle = pal.primary;
    ctx.lineWidth = 5;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    for (let i = 0; i < wave.length; i++) {
      const x = (i / (wave.length - 1)) * w;
      const spike = Math.pow(Math.abs(wave[i]), 1.35) * Math.sign(wave[i]);
      const y = cy + spike * h * 0.42 * (1 + audio.beat * 0.4);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // 22. Warp Stars — 3D high-speed starfield stretching on bass drops
  _starfield(ctx, dt, w, h, cx, cy, pal, audio, forces) {
    const vxOff = forces.length > 0 ? ((forces[0].x / w) - 0.5) * 0.6 : 0;
    const vyOff = forces.length > 0 ? ((forces[0].y / h) - 0.5) * 0.6 : 0;
    const speed = 0.25 + audio.bass * 1.6 + audio.beat * 1.4;

    ctx.lineWidth = 1.8;
    for (let i = 0; i < this.stars.length; i++) {
      const s = this.stars[i];
      const prevZ = s.z;
      s.z -= dt * speed;
      if (s.z <= 0.02) {
        s.x = (Math.random() - 0.5) * 2;
        s.y = (Math.random() - 0.5) * 2;
        s.z = 1;
        continue;
      }
      const sx = cx + ((s.x - vxOff) / s.z) * w * 0.38;
      const sy = cy + ((s.y - vyOff) / s.z) * h * 0.38;
      const px = cx + ((s.x - vxOff) / prevZ) * w * 0.38;
      const py = cy + ((s.y - vyOff) / prevZ) * h * 0.38;

      ctx.strokeStyle = i % 3 === 0 ? '#ffffff' : (i % 2 === 0 ? pal.primary : pal.accent);
      ctx.globalAlpha = Math.min(1, (1 - s.z) * 1.3);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(sx, sy);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // 23. Audio Globe — True 3D rotating wireframe sphere spiking to frequencies
  _globe3d(ctx, time, w, h, cx, cy, scale, pal, audio, forces) {
    const rBase = Math.min(w, h) * 0.25 * scale;
    const rotY = time * 0.55 + (forces.length > 0 ? (forces[0].x / w - 0.5) * 2.5 : 0);
    const rotX = 0.3 + (forces.length > 0 ? (forces[0].y / h - 0.5) * 1.6 : 0);
    const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
    const cosX = Math.cos(rotX), sinX = Math.sin(rotX);

    const lats = 8, lons = 16;
    const pts = [];
    for (let la = 0; la <= lats; la++) {
      const phi = (la / lats) * Math.PI;
      for (let lo = 0; lo < lons; lo++) {
        const theta = (lo / lons) * Math.PI * 2;
        const bVal = audio.bars[(la * 7 + lo) % 64];
        const r = 1 + bVal * 0.42;
        const vx = Math.sin(phi) * Math.cos(theta) * r;
        const vy = Math.cos(phi) * r;
        const vz = Math.sin(phi) * Math.sin(theta) * r;

        const x1 = vx * cosY - vz * sinY;
        const z1 = vx * sinY + vz * cosY;
        const y2 = vy * cosX - z1 * sinX;
        const z2 = vy * sinX + z1 * cosX;
        const p = 3.2 / (3.2 - z2);
        pts.push([cx + x1 * rBase * p, cy + y2 * rBase * p, z2]);
      }
    }

    ctx.strokeStyle = pal.primary;
    ctx.lineWidth = 1.3 + audio.beat * 1.2;
    ctx.beginPath();
    for (let la = 0; la <= lats; la++) {
      for (let lo = 0; lo < lons; lo++) {
        const c = la * lons + lo;
        const nLo = la * lons + ((lo + 1) % lons);
        ctx.moveTo(pts[c][0], pts[c][1]);
        ctx.lineTo(pts[nLo][0], pts[nLo][1]);
        if (la < lats) {
          const dn = (la + 1) * lons + lo;
          ctx.moveTo(pts[c][0], pts[c][1]);
          ctx.lineTo(pts[dn][0], pts[dn][1]);
        }
      }
    }
    ctx.stroke();
  }

  // 24. Bass Tesseract — 3D rotating nested hypercube pumping to bass
  _cube3d(ctx, time, w, h, cx, cy, scale, pal, audio, forces) {
    const base = Math.min(w, h) * 0.22 * scale * (1 + audio.subBass * 0.35);
    const rotY = time * 0.75 + (forces.length > 0 ? (forces[0].x / w - 0.5) * 3 : 0);
    const rotX = time * 0.45 + (forces.length > 0 ? (forces[0].y / h - 0.5) * 2 : 0);
    const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
    const cosX = Math.cos(rotX), sinX = Math.sin(rotX);

    const innerS = 0.42 + audio.mids * 0.35;
    const outerS = 0.95 + audio.beat * 0.25;
    const verts = [];
    for (const s of [innerS, outerS]) {
      for (let x = -1; x <= 1; x += 2) {
        for (let y = -1; y <= 1; y += 2) {
          for (let z = -1; z <= 1; z += 2) {
            const x1 = x * s * cosY - z * s * sinY;
            const z1 = x * s * sinY + z * s * cosY;
            const y2 = y * s * cosX - z1 * sinX;
            const z2 = y * s * sinX + z1 * cosX;
            const p = 3.5 / (3.5 - z2);
            verts.push([cx + x1 * base * p, cy + y2 * base * p]);
          }
        }
      }
    }

    const edges = [
      [0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]
    ];
    ctx.strokeStyle = pal.primary;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (const [a, b] of edges) {
      ctx.moveTo(verts[a + 8][0], verts[a + 8][1]); ctx.lineTo(verts[b + 8][0], verts[b + 8][1]);
    }
    ctx.stroke();

    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (const [a, b] of edges) {
      ctx.moveTo(verts[a][0], verts[a][1]); ctx.lineTo(verts[b][0], verts[b][1]);
    }
    for (let i = 0; i < 8; i++) {
      ctx.moveTo(verts[i][0], verts[i][1]); ctx.lineTo(verts[i + 8][0], verts[i + 8][1]);
    }
    ctx.stroke();
  }

  // 25. Wave Pendulum — 24 synchronized harmonic audio pendulums
  _pendulum(ctx, time, w, h, pal, audio) {
    const n = 24;
    const padX = w * 0.08;
    const span = w - padX * 2;
    const topY = h * 0.14;
    const maxLen = h * 0.62;

    for (let i = 0; i < n; i++) {
      const x0 = padX + (i / (n - 1)) * span;
      const val = audio.bars[Math.floor((i / n) * 64)];
      const len = maxLen * (0.45 + (i / n) * 0.5);
      const ang = Math.sin(time * (1.8 + i * 0.12)) * (0.35 + val * 0.75);
      const bx = x0 + Math.sin(ang) * len * 0.45;
      const by = topY + Math.cos(ang) * len;

      ctx.strokeStyle = `rgba(${pal.rgb}, ${0.22 + val * 0.55})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(x0, topY); ctx.lineTo(bx, by); ctx.stroke();

      ctx.fillStyle = val > 0.6 ? '#ffffff' : (i % 2 === 0 ? pal.primary : pal.accent);
      ctx.beginPath(); ctx.arc(bx, by, 5 + val * 11, 0, Math.PI * 2); ctx.fill();
    }
  }

  // 26. Plasma Flame — Roaring neon spectrum flames from the bottom edge
  _flame(ctx, time, w, h, pal, audio, forces) {
    const tongues = 48;
    const step = w / tongues;
    for (let i = 0; i < tongues; i++) {
      const val = audio.bars[Math.floor((i / tongues) * 64)];
      const x = i * step + step * 0.5;
      let fH = (30 + val * h * 0.68) * (0.85 + Math.sin(time * 9 + i * 0.9) * 0.15);
      for (const f of forces) {
        const d = Math.abs(x - f.x);
        if (d < 160) fH += (1 - d / 160) * h * 0.25;
      }
      const sway = Math.sin(time * 6 + i * 0.7) * (16 + val * 28);
      ctx.fillStyle = val > 0.6 ? pal.accent : pal.primary;
      ctx.globalAlpha = 0.22 + val * 0.65;
      ctx.beginPath();
      ctx.moveTo(x - step * 0.7, h);
      ctx.quadraticCurveTo(x + sway * 0.5, h - fH * 0.6, x + sway, h - fH);
      ctx.quadraticCurveTo(x + sway * 0.5 + step * 0.4, h - fH * 0.5, x + step * 0.7, h);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // 27. Neural Web — Constellation network firing synaptic pulses to music
  _neural(ctx, dt, w, h, pal, audio, forces) {
    const speed = 0.7 + audio.energy * 2.8;
    for (const nd of this.neuralNodes) {
      nd.x += nd.vx * dt * speed;
      nd.y += nd.vy * dt * speed;
      if (nd.x < 0.04 || nd.x > 0.96) nd.vx *= -1;
      if (nd.y < 0.08 || nd.y > 0.92) nd.vy *= -1;
    }

    const linkDist = Math.min(w, h) * (0.2 + audio.bass * 0.14);
    ctx.lineWidth = 1.2 + audio.beat * 1.5;

    for (let i = 0; i < this.neuralNodes.length; i++) {
      const a = this.neuralNodes[i];
      const ax = a.x * w, ay = a.y * h;
      const aval = audio.bars[a.band];

      for (let j = i + 1; j < this.neuralNodes.length; j++) {
        const b = this.neuralNodes[j];
        const bx = b.x * w, by = b.y * h;
        const d = Math.hypot(ax - bx, ay - by);
        if (d < linkDist) {
          ctx.strokeStyle = `rgba(${pal.rgb}, ${(1 - d / linkDist) * (0.25 + aval * 0.75)})`;
          ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(bx, by); ctx.stroke();
        }
      }

      // Connect nearby nodes to your hand!
      for (const f of forces) {
        const d = Math.hypot(ax - f.x, ay - f.y);
        if (d < 220) {
          ctx.strokeStyle = pal.accent;
          ctx.globalAlpha = 1 - d / 220;
          ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(f.x, f.y); ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }

      ctx.fillStyle = aval > 0.55 ? '#ffffff' : pal.primary;
      ctx.beginPath(); ctx.arc(ax, ay, 3 + aval * 6, 0, Math.PI * 2); ctx.fill();
    }
  }

  // 28. Holo Vinyl — Spinning futuristic audio turntable grooves
  _vinyl(ctx, time, w, h, cx, cy, scale, pal, audio) {
    const maxR = Math.min(w, h) * 0.36 * scale;
    const spin = time * (1.8 + audio.bass * 1.2);

    // Concentric vibrating grooves
    for (let g = 1; g <= 12; g++) {
      const u = g / 12;
      const val = audio.bars[g * 4];
      const r = maxR * (0.24 + u * 0.76) * (1 + val * 0.08);
      ctx.strokeStyle = g % 3 === 0 ? pal.accent : pal.primary;
      ctx.globalAlpha = 0.25 + val * 0.75;
      ctx.lineWidth = 1.4 + val * 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r, spin + g, spin + g + Math.PI * 1.55);
      ctx.stroke();
    }

    // Center glowing label + spindle
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(cx, cy, maxR * 0.22 * (1 + audio.beat * 0.15), 0, Math.PI * 2); ctx.stroke();

    // Futuristic reactive tonearm
    const armX = cx + maxR * 1.12;
    const armY = cy - maxR * 0.72;
    const needleR = maxR * (0.45 + audio.mids * 0.25);
    const nx = cx + Math.cos(0.45) * needleR;
    const ny = cy + Math.sin(0.45) * needleR;
    ctx.strokeStyle = pal.accent;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(armX, armY); ctx.lineTo(nx, ny); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(nx, ny, 4 + audio.beat * 4, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }

  // 29. Cyber Eye — Glowing 64-fiber iris that dilates on bass & tracks your hand!
  _eye(ctx, time, w, h, cx, cy, scale, pal, audio, forces) {
    const outerR = Math.min(w, h) * 0.3 * scale;
    const lookX = forces.length > 0 ? Math.max(-36, Math.min(36, (forces[0].x - cx) * 0.12)) : Math.sin(time * 0.7) * 14;
    const lookY = forces.length > 0 ? Math.max(-24, Math.min(24, (forces[0].y - cy) * 0.12)) : Math.cos(time * 0.6) * 8;
    const icx = cx + lookX;
    const icy = cy + lookY;
    const pupilR = outerR * (0.22 + audio.subBass * 0.16 + audio.beat * 0.1);

    // 64 radial iris fibers pulsing to frequency spectrum
    for (let i = 0; i < 64; i++) {
      const ang = (i / 64) * Math.PI * 2;
      const val = audio.bars[i];
      const r1 = pupilR;
      const r2 = outerR * (0.72 + val * 0.42);
      ctx.strokeStyle = val > 0.6 ? pal.accent : pal.primary;
      ctx.lineWidth = 1.6 + val * 2.5;
      ctx.beginPath();
      ctx.moveTo(icx + Math.cos(ang) * r1, icy + Math.sin(ang) * r1);
      ctx.lineTo(icx + Math.cos(ang) * r2, icy + Math.sin(ang) * r2);
      ctx.stroke();
    }

    // Outer cyber sclera rim & glowing pupil ring
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(icx, icy, pupilR, 0, Math.PI * 2); ctx.stroke();

    ctx.strokeStyle = `rgba(${pal.rgb}, 0.65)`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - outerR * 1.45, cy);
    ctx.quadraticCurveTo(cx, cy - outerR * 1.15, cx + outerR * 1.45, cy);
    ctx.quadraticCurveTo(cx, cy + outerR * 1.15, cx - outerR * 1.45, cy);
    ctx.stroke();
  }

  // 30. Mobius Loop — Twisting 3D glowing infinity ribbon
  _mobius(ctx, time, w, h, cx, cy, scale, pal, audio) {
    const rx = Math.min(w * 0.36, h * 0.48) * scale;
    const ry = rx * 0.56;
    const steps = 128;

    for (let strand = 0; strand < 3; strand++) {
      ctx.strokeStyle = strand === 0 ? '#ffffff' : (strand === 1 ? pal.primary : pal.accent);
      ctx.lineWidth = strand === 0 ? 1.8 : 2.6;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = (i / steps) * Math.PI * 2;
        const bVal = audio.bars[i % 64];
        const twist = Math.sin(u * 2 + time * 2.2 + strand * 2.1) * (24 + bVal * 65);
        const x = cx + Math.sin(u + time * 0.4) * rx + Math.cos(u * 3) * twist * 0.35;
        const y = cy + Math.sin(u * 2 + time * 0.8) * ry + twist;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  // Helper: Draw a sculpted multi-layered glowing flower blossom at (fx, fy)
  _drawBlossom(ctx, fx, fy, baseR, rotBase, layers, audio, pal) {
    ctx.save();
    ctx.translate(fx, fy);

    for (const lay of layers) {
      ctx.save();
      ctx.rotate(rotBase * lay.rotDir + lay.rotOff);

      for (let i = 0; i < lay.petals; i++) {
        const ang = (i / lay.petals) * Math.PI * 2;
        const bVal = audio.bars[(i * lay.bandStep + lay.bandOff) % 64];
        const pLen = baseR * lay.rScale * (0.76 + bVal * 0.52);
        const pWid = pLen * lay.width * (0.85 + audio.mids * 0.35);

        ctx.save();
        ctx.rotate(ang);

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(pLen * 0.30, -pWid, pLen * 0.78, -pWid * 0.68, pLen, 0);
        ctx.bezierCurveTo(pLen * 0.78,  pWid * 0.68, pLen * 0.30,  pWid, 0, 0);
        ctx.closePath();

        ctx.fillStyle = lay.col;
        ctx.globalAlpha = lay.fillA + bVal * 0.2;
        ctx.fill();

        ctx.strokeStyle = bVal > 0.68 ? '#ffffff' : lay.col;
        ctx.globalAlpha = Math.min(1, lay.strokeA + bVal * 0.22);
        ctx.lineWidth = 1.2 + bVal * 2.1;
        ctx.stroke();

        // Delicate luminous center vein inside petal
        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = 0.2 + bVal * 0.48;
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.moveTo(pLen * 0.14, 0);
        ctx.lineTo(pLen * 0.82, 0);
        ctx.stroke();

        if (bVal > 0.36 && lay.tips) {
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = bVal * 0.9;
          ctx.beginPath();
          ctx.arc(pLen + 5, 0, 1.6 + bVal * 3.0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    }

    // Glowing flower pistil crown
    const coreR = baseR * 0.17 * (1 + audio.beat * 0.35);
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 1.2;
    for (let s = 0; s < 14; s++) {
      const a = (s / 14) * Math.PI * 2 - rotBase * 0.6;
      const sr = coreR * (0.7 + audio.bars[(s * 4) % 64] * 0.7);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * sr, Math.sin(a) * sr);
      ctx.stroke();
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * sr, Math.sin(a) * sr, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // 31. Floral Bloom — Pure 3-layer glowing sacred lotus blossoming to music & hands
  _floral(ctx, dt, time, w, h, cx, cy, scale, pal, audio, forces) {
    const minDim = Math.min(w, h) * 0.42 * scale;
    const bloom = 0.72 + audio.subBass * 0.35 + audio.mids * 0.28 + audio.beat * 0.22;
    const openHandBoost = forces.some((f) => f.gesture === 'open') ? 0.22 : 0;
    const fistCurl = forces.some((f) => f.gesture === 'fist') ? -0.25 : 0;
    const finalBloom = Math.max(0.45, bloom + openHandBoost + fistCurl);

    const layers = [
      { petals: 16, radius: minDim * 1.02 * finalBloom, width: 0.34, rot:  time * 0.16, col: pal.secondary, fillA: 0.10, strokeA: 0.62, bandStep: 3 },
      { petals: 12, radius: minDim * 0.78 * finalBloom, width: 0.42, rot: -time * 0.24, col: pal.primary,   fillA: 0.16, strokeA: 0.85, bandStep: 4 },
      { petals:  8, radius: minDim * 0.50 * finalBloom, width: 0.52, rot:  time * 0.35, col: pal.accent,    fillA: 0.22, strokeA: 0.95, bandStep: 5 }
    ];

    ctx.save();
    ctx.translate(cx, cy);

    for (const lay of layers) {
      ctx.save();
      ctx.rotate(lay.rot);

      for (let i = 0; i < lay.petals; i++) {
        const ang = (i / lay.petals) * Math.PI * 2;
        const bVal = audio.bars[(i * lay.bandStep) % 64];
        const pLen = lay.radius * (0.78 + bVal * 0.48);
        const pWid = pLen * lay.width * (0.85 + audio.mids * 0.35);

        ctx.save();
        ctx.rotate(ang);

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(pLen * 0.32, -pWid, pLen * 0.76, -pWid * 0.65, pLen, 0);
        ctx.bezierCurveTo(pLen * 0.76,  pWid * 0.65, pLen * 0.32,  pWid, 0, 0);
        ctx.closePath();

        ctx.fillStyle = lay.col;
        ctx.globalAlpha = lay.fillA + bVal * 0.18;
        ctx.fill();

        ctx.strokeStyle = bVal > 0.68 ? '#ffffff' : lay.col;
        ctx.globalAlpha = Math.min(1, lay.strokeA + bVal * 0.2);
        ctx.lineWidth = 1.4 + bVal * 2.2;
        ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.globalAlpha = 0.22 + bVal * 0.48;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(pLen * 0.14, 0);
        ctx.lineTo(pLen * 0.82, 0);
        ctx.stroke();

        if (bVal > 0.32) {
          ctx.fillStyle = '#ffffff';
          ctx.globalAlpha = bVal * 0.9;
          ctx.beginPath();
          ctx.arc(pLen + 6, 0, 1.8 + bVal * 3.2, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }
      ctx.restore();
    }

    const coreR = minDim * 0.15 * (1 + audio.beat * 0.35);
    ctx.strokeStyle = '#ffffff';
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 1.4;
    for (let s = 0; s < 16; s++) {
      const a = (s / 16) * Math.PI * 2 - time * 0.5;
      const sr = coreR * (0.75 + audio.bars[s * 3] * 0.65);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * sr, Math.sin(a) * sr);
      ctx.stroke();
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * sr, Math.sin(a) * sr, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    ctx.restore();
  }

  _drawDriftingPetals(ctx, dt, time, w, h, pal, audio, forces, maxCount) {
    const count = Math.min(maxCount, this.petals.length);
    const windBoost = 1 + audio.bass * 1.6 + audio.beat * 1.8;

    for (let i = 0; i < count; i++) {
      const p = this.petals[i];
      const bVal = audio.bars[p.band];
      p.x += (p.vx * windBoost + Math.sin(time * 1.6 + p.phase) * 0.03) * dt;
      p.y += (p.vy * windBoost + Math.cos(time * 1.3 + p.phase) * 0.025) * dt;
      p.rot += p.rotSpd * dt * (1 + audio.energy * 1.5);

      if (p.x > 1.06) p.x = -0.06;
      if (p.y > 1.06) p.y = -0.06;

      let px = p.x * w;
      let py = p.y * h;

      // Hand gently swirls nearby petals!
      for (const f of forces) {
        const dx = px - f.x;
        const dy = py - f.y;
        const d = Math.hypot(dx, dy);
        if (d > 1 && d < 220) {
          const k = 1 - d / 220;
          px += ((dx / d) * 60 - (dy / d) * 45) * k;
          py += ((dy / d) * 60 + (dx / d) * 45) * k;
        }
      }

      const sz = p.size * (0.85 + bVal * 0.85 + audio.beat * 0.35);
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(p.rot);
      ctx.beginPath();
      ctx.moveTo(-sz * 0.5, 0);
      ctx.bezierCurveTo(-sz * 0.1, -sz * 0.55, sz * 0.45, -sz * 0.4, sz * 0.65, 0);
      ctx.bezierCurveTo(sz * 0.45,  sz * 0.4, -sz * 0.1,  sz * 0.55, -sz * 0.5, 0);
      ctx.closePath();

      ctx.fillStyle = i % 3 === 0 ? '#ffffff' : (i % 2 === 0 ? pal.accent : pal.primary);
      ctx.globalAlpha = 0.25 + bVal * 0.6;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.globalAlpha = 0.35 + bVal * 0.55;
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  // 32. Sakura Drift — Fullscreen swirling cherry-blossom petal storm + blooming corner boughs
  _sakura(ctx, dt, time, w, h, pal, audio, forces) {
    // 4 Blooming corner cherry blossom clusters
    const corners = [
      { x: w * 0.14, y: h * 0.22 },
      { x: w * 0.86, y: h * 0.22 },
      { x: w * 0.16, y: h * 0.78 },
      { x: w * 0.84, y: h * 0.78 }
    ];
    const sakuraLayers = [
      { petals: 5, rScale: 1.0,  width: 0.58, rotDir:  0.22, rotOff: 0.0, col: pal.accent,  fillA: 0.20, strokeA: 0.88, bandStep: 8, bandOff: 2, tips: true },
      { petals: 5, rScale: 0.60, width: 0.52, rotDir: -0.35, rotOff: 0.6, col: '#ffffff',   fillA: 0.16, strokeA: 0.85, bandStep: 9, bandOff: 20, tips: false }
    ];
    const rBase = Math.min(w, h) * 0.14 * (0.85 + audio.bass * 0.4 + audio.beat * 0.25);
    for (let c = 0; c < corners.length; c++) {
      this._drawBlossom(ctx, corners[c].x, corners[c].y, rBase, time + c * 1.4, sakuraLayers, audio, pal);
    }

    // All 85 glowing drifting sakura petals across the full screen!
    this._drawDriftingPetals(ctx, dt, time, w, h, pal, audio, forces, 85);
  }

  // 33. Rose Mandala — Mathematical blooming Rhodonea / Maurer neon rose curves
  _roseMandala(ctx, time, w, h, cx, cy, scale, pal, audio) {
    const maxR = Math.min(w, h) * 0.43 * scale;
    const roses = [
      { k: 7, d: 29, r: maxR * 1.00, rot:  time * 0.14, col: pal.secondary, lw: 1.4 },
      { k: 5, d: 47, r: maxR * 0.82, rot: -time * 0.22, col: pal.primary,   lw: 1.8 },
      { k: 6, d: 19, r: maxR * 0.62, rot:  time * 0.30, col: pal.accent,    lw: 2.2 }
    ];

    ctx.save();
    ctx.translate(cx, cy);

    for (let rIdx = 0; rIdx < roses.length; rIdx++) {
      const rs = roses[rIdx];
      ctx.save();
      ctx.rotate(rs.rot);
      ctx.strokeStyle = rs.col;
      ctx.globalAlpha = 0.62 + audio.energy * 0.35;
      ctx.lineWidth = rs.lw + audio.beat * 1.2;

      ctx.beginPath();
      const steps = 180;
      for (let i = 0; i <= steps; i++) {
        const theta = (i / steps) * Math.PI * 2;
        const bVal = audio.bars[(i + rIdx * 11) % 64];
        const petalWave = Math.sin(rs.k * theta);
        const rad = rs.r * Math.abs(petalWave) * (0.76 + bVal * 0.45 + audio.subBass * 0.2);
        const px = Math.cos(theta) * rad;
        const py = Math.sin(theta) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    ctx.globalAlpha = 1;
    ctx.restore();
  }

  // 34. Vine Garden — Bioluminescent glowing vines curling from screen edges with blooming flowers
  _vines(ctx, time, w, h, pal, audio, forces) {
    const vineCount = 6;
    const budLayers = [
      { petals: 8, rScale: 1.0,  width: 0.44, rotDir:  0.35, rotOff: 0,   col: pal.accent,  fillA: 0.22, strokeA: 0.9, bandStep: 6, bandOff: 4, tips: true },
      { petals: 5, rScale: 0.54, width: 0.50, rotDir: -0.45, rotOff: 0.5, col: '#ffffff',   fillA: 0.18, strokeA: 0.85, bandStep: 8, bandOff: 16, tips: false }
    ];

    for (let v = 0; v < vineCount; v++) {
      const fromLeft = v % 2 === 0;
      const startX = fromLeft ? 0 : w;
      const dir = fromLeft ? 1 : -1;
      const baseY = h * (0.2 + Math.floor(v / 2) * 0.3);
      const bVal = audio.bars[(v * 9) % 64];
      const reach = w * (0.26 + bVal * 0.22 + audio.energy * 0.14);

      const segs = 22;
      let tipX = startX, tipY = baseY;

      ctx.strokeStyle = v % 3 === 0 ? pal.accent : pal.primary;
      ctx.globalAlpha = 0.55 + bVal * 0.45;
      ctx.lineWidth = 2.2 + bVal * 2.4;
      ctx.beginPath();

      for (let s = 0; s <= segs; s++) {
        const u = s / segs;
        let vx = startX + dir * u * reach;
        let vy = baseY + Math.sin(u * Math.PI * 2.2 + time * 1.4 + v) * (42 + bVal * 65) * u;

        // Vines bend gracefully toward your hand!
        for (const f of forces) {
          const d = Math.hypot(vx - f.x, vy - f.y);
          if (d < 240) {
            const k = (1 - d / 240) * u * 0.35;
            vx += (f.x - vx) * k;
            vy += (f.y - vy) * k;
          }
        }

        if (s === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);

        // Glowing leaf shoots along the vine
        if (s > 3 && s < segs && s % 5 === 0) {
          const leafSide = (s % 10 === 0 ? 1 : -1);
          const lLen = 18 + bVal * 22;
          ctx.moveTo(vx, vy);
          ctx.quadraticCurveTo(vx + dir * lLen * 0.5, vy + leafSide * lLen, vx + dir * lLen, vy + leafSide * lLen * 0.4);
          ctx.moveTo(vx, vy);
        }

        tipX = vx;
        tipY = vy;
      }
      ctx.stroke();

      // Blooming radiant flower at the tip of every vine!
      const flowerR = (26 + bVal * 46 + audio.beat * 18);
      this._drawBlossom(ctx, tipX, tipY, flowerR, time + v, budLayers, audio, pal);
    }
    ctx.globalAlpha = 1;
  }

  // 35. Word Impact Stage — Clean minimal bottom bass horizon (kinetic typography drawn on top!)
  _wordImpactHorizon(ctx, w, h, pal, audio) {
    const bars = 48;
    const padX = w * 0.08;
    const spanW = w - padX * 2;
    const barW = Math.max(3, (spanW / bars) * 0.56);
    const baseY = h * 0.92;
    for (let i = 0; i < bars; i++) {
      const val = audio.bars[Math.floor((i / bars) * 64)];
      const bh = 4 + val * h * 0.14;
      const bx = padX + (i / bars) * spanW;
      ctx.fillStyle = val > 0.65 ? pal.accent : pal.primary;
      ctx.globalAlpha = 0.22 + val * 0.55;
      ctx.fillRect(bx | 0, (baseY - bh) | 0, barW | 0, bh | 0);
    }
    ctx.globalAlpha = 1;
  }

  // Shared Middle Word Impact Overlay — Works on top of ANY visual mode!
  renderWordImpactOverlay(ctx, w, h, cx, cy, scale, pal, audio, forces, wordSnap) {
    const hasWord = Boolean(wordSnap && wordSnap.hasLyrics && wordSnap.activeWord);
    const mainWord = hasWord ? wordSnap.activeWord.toUpperCase() : 'PLAY MUSIC';
    const msSince = hasWord ? Math.max(0, wordSnap.msSinceHit) : 400;

    const slamT = Math.min(1, msSince / 150);
    const slamEase = 1 - Math.pow(1 - slamT, 3);
    const slamScale = (1.52 - 0.52 * slamEase) * (1 + audio.beat * 0.12 + audio.drop * 0.16);
    const echoOffset = (1 - slamEase) * 26 + audio.beat * 7;

    const wIdx = hasWord ? Math.max(0, wordSnap.activeWordIdx) : 0;
    const tiltRad = ((wIdx % 2 === 0 ? -1 : 1) * 0.048) * (1 - slamEase * 0.45);

    const handShiftX = forces.length > 0 ? (forces[0].x - cx) * 0.06 : 0;
    const handShiftY = forces.length > 0 ? (forces[0].y - cy) * 0.05 : 0;
    const wx = cx + handShiftX;
    const wy = cy - h * 0.02 + handShiftY;

    const maxFont = Math.min(w * 0.14, h * 0.23, 146) * scale;
    const lenFactor = mainWord.length > 8 ? (8 / mainWord.length) : 1;
    const fontSize = Math.max(38, Math.round(maxFont * lenFactor));

    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(tiltRad);
    ctx.scale(slamScale, slamScale);
    ctx.font = `900 ${fontSize}px 'Segoe UI', Impact, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Dark soft drop halo so giant kinetic word reads cleanly over bright visualizers too
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.72)';
    ctx.lineWidth = Math.max(8, fontSize * 0.12);
    ctx.lineJoin = 'round';
    ctx.strokeText(mainWord, 0, 0);

    // Chromatic echo layers
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = pal.secondary;
    ctx.globalAlpha = 0.55 * (1 - slamEase * 0.45);
    ctx.fillText(mainWord, -echoOffset, -echoOffset * 0.35);

    ctx.fillStyle = pal.accent;
    ctx.globalAlpha = 0.65 * (1 - slamEase * 0.35);
    ctx.fillText(mainWord, echoOffset, echoOffset * 0.35);

    // Neon rim + crisp white core
    ctx.globalAlpha = 0.92;
    ctx.strokeStyle = pal.primary;
    ctx.lineWidth = Math.max(2, fontSize * 0.03);
    ctx.strokeText(mainWord, 0, 0);

    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#ffffff';
    ctx.globalAlpha = 1;
    ctx.fillText(mainWord, 0, 0);
    ctx.restore();

    // Expanding impact ring
    if (msSince < 240) {
      const rProg = msSince / 240;
      const ringR = 55 + rProg * Math.min(w, h) * 0.34;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = pal.primary;
      ctx.globalAlpha = (1 - rProg) * 0.7;
      ctx.lineWidth = 3 * (1 - rProg);
      ctx.beginPath();
      ctx.arc(wx, wy, ringR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Sentence progress strip below the giant word
    if (hasWord && wordSnap.words.length > 1) {
      const stripY = cy + h * 0.21;
      const stripFont = Math.max(15, Math.min(24, Math.round(w * 0.018)));
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      ctx.font = `700 ${stripFont}px 'Segoe UI', system-ui, sans-serif`;
      ctx.textBaseline = 'middle';

      const gap = 11;
      const widths = wordSnap.words.map((wd) => ctx.measureText(wd).width);
      const totalW = widths.reduce((a, b) => a + b, 0) + gap * (wordSnap.words.length - 1);
      const scaleStrip = totalW > w * 0.86 ? (w * 0.86) / totalW : 1;

      ctx.translate(cx, stripY);
      ctx.scale(scaleStrip, scaleStrip);
      let cursorX = -totalW * 0.5;
      ctx.textAlign = 'left';

      for (let i = 0; i < wordSnap.words.length; i++) {
        const isCurr = i === wordSnap.activeWordIdx;
        const isPast = i < wordSnap.activeWordIdx;
        ctx.strokeStyle = 'rgba(0,0,0,0.75)';
        ctx.lineWidth = 4;
        ctx.strokeText(wordSnap.words[i], cursorX, isCurr ? -4 : 0);
        ctx.fillStyle = isCurr ? pal.primary : isPast ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.34)';
        ctx.fillText(wordSnap.words[i], cursorX, isCurr ? -4 : 0);
        if (isCurr) {
          ctx.fillStyle = pal.accent;
          ctx.fillRect(cursorX, stripFont * 0.58, widths[i], 3);
        }
        cursorX += widths[i] + gap;
      }
      ctx.restore();
    }
  }
}
