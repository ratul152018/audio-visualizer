/**
 * VisualizerEngine — 80+ FPS Fullscreen Music + Hand-Interactive Visualizer
 * Modes:
 *  - 'orbital' : 360° Sonic Reactor (circular 64-bar spectrum + inner wave + beat shockwaves + particles)
 *  - 'bars'    : Mirrored Fullscreen Neon Spectrum Equalizer + Peak Caps + Audio Sparks
 *  - 'wave'    : Multi-Layered Liquid Sound Oscilloscope Ribbons
 *  - 'cosmos'  : Beat-Reactive Fullscreen Stardust Galaxy
 *  - 'tunnel'  : 3D Sound-Warped Hyperspace Rings
 */

import { ExtraModeRenderer } from './extraModes.js?v=17';

const PALETTE_ORDER = ['cyan', 'synthwave', 'solar', 'emerald', 'mono'];

const PALETTES = {
  cyan: {
    name: 'ELECTRIC CYAN',
    ramp: ['#1d4ed8', '#0284c7', '#22d3ee', '#a5f3fc', '#ffffff'],
    primary: '#22d3ee',
    secondary: '#6366f1',
    accent: '#f0abfc',
    rgb: '34, 211, 238',
    secRgb: '99, 102, 241'
  },
  synthwave: {
    name: 'SYNTHWAVE',
    ramp: ['#701a75', '#d946ef', '#ec4899', '#38bdf8', '#ffffff'],
    primary: '#ec4899',
    secondary: '#a855f7',
    accent: '#38bdf8',
    rgb: '236, 72, 153',
    secRgb: '56, 189, 248'
  },
  solar: {
    name: 'SOLAR BASS',
    ramp: ['#9f1239', '#ea580c', '#f59e0b', '#fde047', '#ffffff'],
    primary: '#f97316',
    secondary: '#e11d48',
    accent: '#fef08a',
    rgb: '249, 115, 22',
    secRgb: '250, 204, 21'
  },
  emerald: {
    name: 'ACID EMERALD',
    ramp: ['#065f46', '#0d9488', '#10b981', '#6ee7b7', '#ffffff'],
    primary: '#10b981',
    secondary: '#06b6d4',
    accent: '#a7f3d0',
    rgb: '16, 185, 129',
    secRgb: '34, 211, 238'
  },
  mono: {
    name: 'PURE WHITE',
    ramp: ['#94a3b8', '#cbd5e1', '#e2e8f0', '#f8fafc', '#ffffff'],
    primary: '#ffffff',
    secondary: '#cbd5e1',
    accent: '#ffffff',
    rgb: '255, 255, 255',
    secRgb: '203, 213, 225'
  }
};

function createGlowSprite(hexColor) {
  const size = 22;
  const half = size / 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.22, '#ffffffdd');
  grad.addColorStop(0.45, hexColor + 'cc');
  grad.addColorStop(0.75, hexColor + '28');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return c;
}

function createAuraSprite(rgbStr) {
  const size = 96;
  const half = size / 2;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, `rgba(${rgbStr}, 0.55)`);
  grad.addColorStop(0.45, `rgba(${rgbStr}, 0.16)`);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return c;
}

export class VisualizerEngine {
  constructor(container) {
    this.container = container;
    this.config = {
      mode: 'orbital',      // 35 modes!
      palette: 'cyan',
      particleCount: 200,
      forceStrength: 1.0,
      bpmShakeEnabled: true,
      wordImpactOverlay: false
    };

    this.time = 0;
    this.fps = 60;
    this._frameCount = 0;
    this._fpsTimer = performance.now();

    // Interactive anchor & scale (Pinch drags anchor, 2-Hand Pinch scales!)
    this.anchorX = 0.5;
    this.anchorY = 0.5;
    this.targetAnchorX = 0.5;
    this.targetAnchorY = 0.5;
    this.vizScale = 1.0;

    // AR mirror backdrop
    this.arActive = false;
    this.arVideo = null;
    this.arOpacity = 0.28;

    // Beat shockwaves, Lyric line-change pulses, Drop shake & Peace color waves
    this.shockwaves = [];
    this.lyricPulses = [];
    this.colorWave = null;
    this.dropShake = 0;
    this.dropFlash = 0;
    this.dropBoost = 0;
    this.handStates = new Map();
    this.twoHandZoom = { active: false, startDist: 0, startScale: 1 };
    this.onPaletteChange = null;

    // Tunnel rings pool
    this.tunnelRings = [];
    for (let i = 0; i < 16; i++) {
      this.tunnelRings.push({ z: i / 16, rot: i * 0.25, pulse: 0 });
    }
    this.extraModes = new ExtraModeRenderer();

    // Opaque high-FPS Canvas 2D
    this.canvas = document.createElement('canvas');
    this.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;';
    this.container.appendChild(this.canvas);
    this.ctx = this.canvas.getContext('2d', { alpha: false, desynchronized: true }) ||
               this.canvas.getContext('2d', { alpha: false });
    this.ctx.imageSmoothingEnabled = false;

    this._sprites = [];
    this._auraSprites = {};
    this._buildPaletteSprites(this.config.palette);

    this.resize();
    this._buildParticles(this.config.particleCount);

    window.addEventListener('resize', () => this.resize());
    document.addEventListener('fullscreenchange', () => this.resize());
  }

  _buildPaletteSprites(key) {
    const pal = PALETTES[key] || PALETTES.cyan;
    this._palette = pal;
    this._sprites = pal.ramp.map((hex) => createGlowSprite(hex));
    this._auraSprites = {
      primary: createAuraSprite(pal.rgb),
      fist:    createAuraSprite('244, 63, 94'),
      pinch:   createAuraSprite('251, 191, 36'),
      point:   createAuraSprite('52, 211, 153')
    };
  }

  setArActive(active, videoEl = null, opacity = null) {
    this.arActive = active;
    if (videoEl) this.arVideo = videoEl;
    if (opacity !== null) this.arOpacity = opacity;
  }

  resize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.dpr = (w * h > 950000 || document.fullscreenElement) ? 1.0 : Math.min(window.devicePixelRatio || 1, 1.15);
    this.width = w;
    this.height = h;
    this.canvas.width = Math.floor(w * this.dpr);
    this.canvas.height = Math.floor(h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = false;

    this.ctx.fillStyle = '#000000';
    this.ctx.fillRect(0, 0, w, h);
  }

  _buildParticles(count) {
    this.count = Math.max(100, Math.min(2400, count));
    this.x = new Float32Array(this.count);
    this.y = new Float32Array(this.count);
    this.px = new Float32Array(this.count);
    this.py = new Float32Array(this.count);
    this.vx = new Float32Array(this.count);
    this.vy = new Float32Array(this.count);
    this.hx = new Float32Array(this.count);
    this.hy = new Float32Array(this.count);
    this.energy = new Float32Array(this.count);
    this.size = new Float32Array(this.count);
    this.band = new Uint8Array(this.count); // Maps each particle to one of 64 audio frequency bands!
    this.phase = new Float32Array(this.count);
    this.pinchLocked = new Int8Array(this.count);
    this.pinchLocked.fill(-1);
    this._streakBuf = new Float32Array(this.count * 4);

    for (let i = 0; i < this.count; i++) {
      const rx = Math.random();
      const ry = Math.random();
      this.hx[i] = rx;
      this.hy[i] = ry;
      this.x[i] = rx * this.width;
      this.y[i] = ry * this.height;
      this.px[i] = this.x[i];
      this.py[i] = this.y[i];
      this.size[i] = 3.5 + Math.random() * 5.5;
      this.band[i] = i % 64;
      this.phase[i] = Math.random() * Math.PI * 2;
      this.energy[i] = 0.2;
    }
  }

  setConfig(partial) {
    const prevCount = this.config.particleCount;
    const prevPalette = this.config.palette;
    Object.assign(this.config, partial);
    if (this.config.particleCount !== prevCount) {
      this._buildParticles(this.config.particleCount);
    }
    if (this.config.palette !== prevPalette) {
      this._buildPaletteSprites(this.config.palette);
    }
  }

  resetView() {
    this.targetAnchorX = 0.5;
    this.targetAnchorY = 0.5;
    this.vizScale = 1.0;
    this.triggerShockwave(this.width * 0.5, this.height * 0.5, 1.3);
  }

  triggerShockwave(px, py, strength = 1.2) {
    this.shockwaves.push({
      x: px,
      y: py,
      radius: 20,
      maxRadius: Math.hypot(this.width, this.height) * 0.78,
      strength
    });
  }

  /**
   * Fired on a heavy musical BEAT DROP!
   * Automatically shifts color palette with a sweeping chromatic wave, triggers punchy camera shake,
   * triple supernova shockwaves, screen-edge drop glow, and massive full-screen particle detonation.
   */
  triggerBeatDrop(ox, oy) {
    this.dropShake = 1.0;
    this.dropFlash = 1.0;
    this.dropBoost = 1.0;

    // Automatically change color theme with the Beat Drop!
    this.cyclePaletteWithWave(ox, oy);

    // Triple staggered supernova shockwave rings
    const maxR = Math.hypot(this.width, this.height) * 1.05;
    this.shockwaves.push(
      { x: ox, y: oy, radius: 14, maxRadius: maxR, strength: 2.8 },
      { x: ox, y: oy, radius: 48, maxRadius: maxR, strength: 2.1 },
      { x: ox, y: oy, radius: 92, maxRadius: maxR, strength: 1.5 }
    );

    // Massive full-screen supernova + cyclone particle detonation
    const xArr = this.x, yArr = this.y, vxArr = this.vx, vyArr = this.vy, enArr = this.energy;
    for (let i = 0; i < this.count; i++) {
      const dx = xArr[i] - ox;
      const dy = yArr[i] - oy;
      const dist = Math.sqrt(dx * dx + dy * dy) + 1;
      const ux = dx / dist;
      const uy = dy / dist;
      const blast = 520 + Math.random() * 360;
      const twist = ((i & 1) === 0 ? 1 : -1) * 240;
      vxArr[i] += ux * blast - uy * twist;
      vyArr[i] += uy * blast + ux * twist;
      enArr[i] = 1.0;
    }
  }

  /**
   * Fired on every individual word hit in Word Impact mode!
   * Launches a crisp centered particle burst + micro shake so every word physically hits the screen.
   */
  triggerWordBurst() {
    const ox = this.anchorX * this.width;
    const oy = this.anchorY * this.height;
    this.dropShake = Math.max(this.dropShake, 0.28);
    this.shockwaves.push({
      x: ox,
      y: oy,
      radius: 26,
      maxRadius: Math.min(this.width, this.height) * 0.58,
      strength: 1.0
    });

    const xArr = this.x, yArr = this.y, vxArr = this.vx, vyArr = this.vy, enArr = this.energy;
    const hitR = Math.min(this.width, this.height) * 0.48;
    for (let i = 0; i < this.count; i++) {
      const dx = xArr[i] - ox;
      const dy = yArr[i] - oy;
      const dist = Math.sqrt(dx * dx + dy * dy) + 1;
      if (dist < hitR) {
        const k = 1 - dist / hitR;
        vxArr[i] += (dx / dist) * (140 + k * 240);
        vyArr[i] += (dy / dist) * (140 + k * 240);
        enArr[i] = Math.min(1, enArr[i] + 0.55 + k * 0.45);
      }
    }
  }

  /**
   * Fired automatically whenever the real-time lyric line changes!
   * Ignites particles across the screen with an upward fountain lift + luminous expanding wave.
   */
  triggerLyricLinePulse() {
    const w = this.width;
    const h = this.height;
    const ox = w * 0.5;
    const oy = h * 0.80; // Originates right where the active lyric text glows

    this.lyricPulses.push({
      x: ox,
      y: oy,
      radius: 24,
      maxRadius: Math.hypot(w, h) * 0.92,
      strength: 1.35
    });

    // Immediate crisp burst + upward shimmer lift on particles so every line switch pops visually!
    const xArr = this.x;
    const yArr = this.y;
    const vxArr = this.vx;
    const vyArr = this.vy;
    const enArr = this.energy;

    for (let i = 0; i < this.count; i++) {
      const dx = xArr[i] - ox;
      const dy = yArr[i] - oy;
      const dist = Math.sqrt(dx * dx + dy * dy) + 1;
      const falloff = Math.max(0.18, 1 - dist / (Math.max(w, h) * 0.85));

      // Outward wave + crisp upward lift from the lyric line
      vxArr[i] += (dx / dist) * (95 + falloff * 180) + (Math.random() - 0.5) * 45;
      vyArr[i] += (dy / dist) * (80 + falloff * 140) - (130 * falloff);
      enArr[i] = Math.min(1.0, enArr[i] + 0.45 + falloff * 0.55);
    }
  }

  cyclePaletteWithWave(px, py) {
    const idx = PALETTE_ORDER.indexOf(this.config.palette);
    const nextKey = PALETTE_ORDER[(idx + 1) % PALETTE_ORDER.length];
    this.config.palette = nextKey;
    this._buildPaletteSprites(nextKey);
    this.colorWave = {
      x: px,
      y: py,
      radius: 16,
      maxRadius: Math.hypot(this.width, this.height) * 1.1,
      color: this._palette.primary
    };
    if (typeof this.onPaletteChange === 'function') {
      this.onPaletteChange(nextKey, this._palette.name);
    }
  }

  update(dt, audio, interactors = [], wordSnap = null) {
    const safeDt = Math.min(Math.max(dt, 0.004), 0.036);
    // Visual animation clock dynamically speeds up & slows down with song tempo & energy!
    const tempoSpeed = (audio && audio.speedMult ? audio.speedMult : 1.0) + this.dropBoost * 1.15;
    const visualDt = safeDt * tempoSpeed;
    this.time += visualDt;

    this._frameCount++;
    const now = performance.now();
    if (now - this._fpsTimer >= 500) {
      this.fps = Math.round((this._frameCount * 1000) / (now - this._fpsTimer));
      this._frameCount = 0;
      this._fpsTimer = now;
    }

    const w = this.width;
    const h = this.height;

    // Auto beat shockwave on regular kicks + FULL SUPERNOVA on heavy BEAT DROPS!
    if (audio.isDropFrame) {
      this.triggerBeatDrop(this.anchorX * w, this.anchorY * h);
    } else if (audio.isBeatFrame && audio.beat > 0.25) {
      this.triggerShockwave(this.anchorX * w, this.anchorY * h, 0.85 + audio.beat * 1.15);
    }

    this.dropShake *= Math.pow(0.018, safeDt);
    this.dropFlash *= Math.pow(0.035, safeDt);
    this.dropBoost *= Math.pow(0.22, safeDt);

    // Smooth center anchor glide
    this.anchorX += (this.targetAnchorX - this.anchorX) * 0.14;
    this.anchorY += (this.targetAnchorY - this.anchorY) * 0.14;
    const cx = this.anchorX * w;
    const cy = this.anchorY * h;

    // Process hand gestures (Fist Charge -> Blast, Pinch Lock & Drag Center, Two-Hand Scale, Peace Color Wave)
    const pendingBlasts = [];
    const seenIds = new Set();
    const activePinchSlots = new Set();
    const pinchingHands = [];

    const forces = interactors.map((hand, idx) => {
      const id = hand.id || `hand-${idx}`;
      seenIds.add(id);

      const x = hand.x * w;
      const y = hand.y * h;
      const vx = (hand.vx || 0) * w * 0.045;
      const vy = (hand.vy || 0) * h * 0.045;
      const peakVx = (hand.peakVx !== undefined ? hand.peakVx : (hand.vx || 0)) * w * 0.065;
      const peakVy = (hand.peakVy !== undefined ? hand.peakVy : (hand.vy || 0)) * h * 0.065;
      const gesture = hand.gesture || 'open';

      let st = this.handStates.get(id);
      if (!st) {
        st = { charge: 0, pinchHold: 0, prevGesture: gesture, lastX: x, lastY: y, lastPeaceMs: 0, draggingCenter: false };
        this.handStates.set(id, st);
      }

      const moveX = x - st.lastX;
      const moveY = y - st.lastY;

      // Peace Sign -> Animated Color Wave Theme Cycle
      if (gesture === 'peace' && (st.prevGesture !== 'peace' || (now - st.lastPeaceMs) > 1400)) {
        st.lastPeaceMs = now;
        this.cyclePaletteWithWave(x, y);
      }

      // Pinch -> Tight particle grip + drag central Sonic Reactor / Tunnel if pinched near center!
      if (gesture === 'pinch') {
        activePinchSlots.add(idx);
        pinchingHands.push({ x, y });
        st.pinchHold = Math.min(1, st.pinchHold + safeDt * 0.45);
        if (st.prevGesture !== 'pinch') {
          const distToCenter = Math.hypot(x - cx, y - cy);
          st.draggingCenter = distToCenter < Math.min(w, h) * 0.24 * this.vizScale;
        }
        if (st.draggingCenter && !this.twoHandZoom.active) {
          this.targetAnchorX = Math.max(0.18, Math.min(0.82, x / w));
          this.targetAnchorY = Math.max(0.22, Math.min(0.78, y / h));
        }
      } else {
        st.pinchHold = 0;
        st.draggingCenter = false;
      }

      // Fist Charge -> Open Palm Sonic Blast
      if (gesture === 'fist') {
        st.charge = Math.min(1, st.charge + safeDt * 0.5);
      } else if (gesture === 'open' && st.charge > 0.12) {
        pendingBlasts.push({
          x, y,
          charge: st.charge,
          shootVx: peakVx,
          shootVy: peakVy,
          throwSpeed: Math.hypot(peakVx, peakVy),
          radius: 260 + st.charge * Math.max(320, w * 0.25)
        });
        this.triggerShockwave(x, y, 1.3 + st.charge * 1.6);
        st.charge = 0;
      } else {
        st.charge = Math.max(0, st.charge - safeDt * 1.4);
      }

      st.prevGesture = gesture;
      st.lastX = x;
      st.lastY = y;

      return { id, idx, x, y, moveX, moveY, vx, vy, gesture, charge: st.charge, pinchHold: st.pinchHold };
    });

    // Two-hand pinch live visualizer scale!
    if (pinchingHands.length === 2) {
      const dist = Math.hypot(pinchingHands[1].x - pinchingHands[0].x, pinchingHands[1].y - pinchingHands[0].y);
      if (!this.twoHandZoom.active) {
        this.twoHandZoom.active = true;
        this.twoHandZoom.startDist = Math.max(40, dist);
        this.twoHandZoom.startScale = this.vizScale;
      } else {
        this.vizScale = Math.max(0.55, Math.min(1.65, this.twoHandZoom.startScale * (dist / this.twoHandZoom.startDist)));
      }
    } else {
      this.twoHandZoom.active = false;
    }

    for (const key of this.handStates.keys()) {
      if (!seenIds.has(key)) this.handStates.delete(key);
    }

    for (let i = 0; i < this.count; i++) {
      const slot = this.pinchLocked[i];
      if (slot >= 0 && !activePinchSlots.has(slot)) this.pinchLocked[i] = -1;
    }

    // Advance shockwaves, lyric line-change pulses & color wave
    for (let s = this.shockwaves.length - 1; s >= 0; s--) {
      const sw = this.shockwaves[s];
      sw.radius += safeDt * (680 + audio.bass * 360);
      sw.strength *= 0.94;
      if (sw.radius > sw.maxRadius || sw.strength < 0.05) this.shockwaves.splice(s, 1);
    }
    for (let l = this.lyricPulses.length - 1; l >= 0; l--) {
      const lp = this.lyricPulses[l];
      lp.radius += safeDt * 840;
      lp.strength *= 0.95;
      if (lp.radius > lp.maxRadius || lp.strength < 0.05) this.lyricPulses.splice(l, 1);
    }

    if (this.colorWave) {
      this.colorWave.radius += safeDt * 1180;
      if (this.colorWave.radius > this.colorWave.maxRadius) this.colorWave = null;
    }

    // 1. Opaque Pure Black Trail Backdrop (or AR Mirror) + BPM Shake + Beat-Drop Camera Shake
    const ctx = this.ctx;
    ctx.save();
    let shakeX = 0;
    let shakeY = 0;
    if (this.config.bpmShakeEnabled && audio) {
      shakeX += audio.bpmShakeX || 0;
      shakeY += audio.bpmShakeY || 0;
    }
    if (this.dropShake > 0.02) {
      const mag = this.dropShake * 20;
      shakeX += (Math.random() - 0.5) * mag * 2;
      shakeY += (Math.random() - 0.5) * mag * 2;
    }
    if (Math.abs(shakeX) > 0.1 || Math.abs(shakeY) > 0.1) {
      ctx.translate(shakeX, shakeY);
    }

    ctx.globalCompositeOperation = 'source-over';
    if (this.arActive && this.arVideo && this.arVideo.readyState >= 2) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(-26, -26, w + 52, h + 52);
      ctx.save();
      ctx.globalAlpha = this.arOpacity;
      ctx.scale(-1, 1);
      ctx.drawImage(this.arVideo, -w, 0, w, h);
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.fillRect(-26, -26, w + 52, h + 52);
    }

    // Dramatic Full-Stage Color Bloom + Border Flash on Beat Drops
    if (this.dropFlash > 0.03) {
      const fR = Math.floor(Math.max(w, h) * (0.48 + (1 - this.dropFlash) * 0.45));
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = this.dropFlash * 0.58;
      ctx.drawImage(this._auraSprites.primary, (cx | 0) - fR, (cy | 0) - fR, fR * 2, fR * 2);
      ctx.strokeStyle = this._palette.primary;
      ctx.lineWidth = 10 * this.dropFlash;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.globalAlpha = 1;
    }

    // 2. Audio-Reactive + Hand-Interactive Particles (scaled with song tempo!)
    this._updateAndRenderParticles(ctx, safeDt, visualDt, audio, forces, pendingBlasts, cx, cy);

    // 3. Primary Audio Visualization Layer (30 modes, all speed-scaled with song tempo!)
    const mode = this.config.mode;
    if (mode === 'orbital') {
      this._renderOrbitalReactor(ctx, audio, forces, cx, cy);
    } else if (mode === 'bars') {
      this._renderNeonBars(ctx, audio, forces);
    } else if (mode === 'wave') {
      this._renderLiquidWaves(ctx, audio, forces);
    } else if (mode === 'tunnel') {
      this._renderHyperspaceTunnel(ctx, visualDt, audio, forces, cx, cy);
    } else if (mode === 'cosmos') {
      this._renderCosmosPulse(ctx, audio, cx, cy);
    } else {
      this.extraModes.render(mode, ctx, visualDt, this.time, w, h, cx, cy, this.vizScale, this._palette, audio, forces, wordSnap);
    }

    // 4. Shockwave, Lyric Line-Change Ripples & Color Wave Rings
    ctx.globalCompositeOperation = 'lighter';
    for (const sw of this.shockwaves) {
      const alpha = Math.max(0, (1 - sw.radius / sw.maxRadius) * 0.65);
      ctx.strokeStyle = `rgba(${this._palette.rgb}, ${alpha})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const lp of this.lyricPulses) {
      const alpha = Math.max(0, (1 - lp.radius / lp.maxRadius) * 0.75);
      ctx.strokeStyle = this._palette.accent;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(lp.x, lp.y, lp.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (this.colorWave) {
      const alpha = Math.max(0, 1 - this.colorWave.radius / this.colorWave.maxRadius);
      ctx.strokeStyle = this.colorWave.color;
      ctx.lineWidth = 3.5;
      ctx.globalAlpha = alpha * 0.8;
      ctx.beginPath();
      ctx.arc(this.colorWave.x, this.colorWave.y, this.colorWave.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 5. Middle Word Impact Kinetic Typography Overlay (can run over ANY visual mode!)
    if (this.config.wordImpactOverlay || mode === 'wordimpact') {
      this.extraModes.renderWordImpactOverlay(ctx, w, h, cx, cy, this.vizScale, this._palette, audio, forces, wordSnap);
    }

    // 6. Hand / Mouse Energy Auras
    if (forces.length > 0) {
      this._renderHandAuras(ctx, forces, audio);
    }

    ctx.restore();
  }

  _updateAndRenderParticles(ctx, dt, visualDt, audio, forces, pendingBlasts, cx, cy) {
    const w = this.width;
    const h = this.height;
    const xArr = this.x, yArr = this.y, pxArr = this.px, pyArr = this.py;
    const vxArr = this.vx, vyArr = this.vy, hxArr = this.hx, hyArr = this.hy;
    const enArr = this.energy, szArr = this.size, bandArr = this.band, phArr = this.phase;
    const pinchLockedArr = this.pinchLocked;

    const bars = audio.bars;
    const beatKick = audio.isBeatFrame ? audio.beat : 0;
    const beatEnv = audio.beat;
    const bassBoost = audio.bass;
    const highsBoost = audio.highs;
    const strength = this.config.forceStrength;
    const sprites = this._sprites;
    const maxSpr = sprites.length - 1;
    const streakBuf = this._streakBuf;
    let streakLen = 0;

    const hasForces = forces.length > 0;
    const hasBlasts = pendingBlasts.length > 0;
    const hasLyricPulses = this.lyricPulses.length > 0;
    const openRadius = Math.max(350, w * 0.27);
    const dtStep = Math.min(0.48, visualDt * 9.5);
    const t = this.time;

    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < this.count; i++) {
      let x = xArr[i];
      let y = yArr[i];
      pxArr[i] = x;
      pyArr[i] = y;
      let vx = vxArr[i];
      let vy = vyArr[i];

      const bandVal = bars[bandArr[i]];
      const lockedSlot = pinchLockedArr[i];
      let isPinchHeld = false;

      if (lockedSlot >= 0 && forces[lockedSlot] && forces[lockedSlot].gesture === 'pinch') {
        isPinchHeld = true;
        const pf = forces[lockedSlot];
        x += pf.moveX;
        y += pf.moveY;
        const pdx = x - pf.x;
        const pdy = y - pf.y;
        const pDist = Math.sqrt(pdx * pdx + pdy * pdy) + 0.01;
        const holdR = 32 + pf.pinchHold * 36;
        const pullIn = pDist > holdR ? (pDist - holdR) * 32 : pDist * 4.5;
        vx += (-(pdx / pDist) * pullIn - (pdy / pDist) * (200 + bassBoost * 320)) * dt;
        vy += (-(pdy / pDist) * pullIn + (pdx / pDist) * (200 + bassBoost * 320)) * dt;
        vx *= 0.86;
        vy *= 0.86;
      } else {
        const tx = hxArr[i] * w;
        const ty = hyArr[i] * h;
        const ph = phArr[i];
        const swirl = 20 + bassBoost * 65;
        vx += ((tx - x) * 1.1 + Math.sin(y * 0.008 + t * 1.4 + ph) * swirl) * dt;
        vy += ((ty - y) * 1.1 + Math.cos(x * 0.008 - t * 1.3 + ph) * swirl) * dt;

        // Punchy Beat Radial Snap + Tangential Kick Swirl on every bass drop!
        if (beatKick > 0.15) {
          const dx = x - cx;
          const dy = y - cy;
          const d = Math.sqrt(dx * dx + dy * dy) + 1;
          const ux = dx / d;
          const uy = dy / d;
          const radialPower = beatKick * (185 + bandVal * 260);
          const swirlPower = beatKick * 95 * ((i & 1) === 0 ? 1 : -1);
          vx += ux * radialPower - uy * swirlPower;
          vy += uy * radialPower + ux * swirlPower;
        }

        // Ongoing rhythmic bass sway & hi-hat sparkle jitter
        if (highsBoost > 0.3 && bandArr[i] > 38) {
          vx += (Math.random() - 0.5) * highsBoost * 45;
          vy += (Math.random() - 0.5) * highsBoost * 45;
        }

        // Sweeping lyric line-change wave ring lifts & energizes particles as it passes
        if (hasLyricPulses) {
          for (let l = 0; l < this.lyricPulses.length; l++) {
            const lp = this.lyricPulses[l];
            const ldx = x - lp.x;
            const ldy = y - lp.y;
            const lDist = Math.sqrt(ldx * ldx + ldy * ldy) + 0.1;
            const band = Math.abs(lDist - lp.radius);
            if (band < 64) {
              const k = (1 - band / 64) * lp.strength * 680;
              vx += (ldx / lDist) * k * dt;
              vy += ((ldy / lDist) * k - 220) * dt;
            }
          }
        }
      }

      let en = Math.max(enArr[i] * 0.925, bandVal * 0.92 + beatEnv * 0.65);

      if (hasForces && !isPinchHeld) {
        for (let fIdx = 0; fIdx < forces.length; fIdx++) {
          const f = forces[fIdx];
          const dx = x - f.x;
          const dy = y - f.y;
          const distSq = dx * dx + dy * dy + 1;
          const fistRadius = 240 + f.charge * Math.max(360, w * 0.32);
          const pinchRadius = 65 + f.pinchHold * 85;
          const radius = f.gesture === 'open' ? openRadius : f.gesture === 'fist' ? fistRadius : f.gesture === 'pinch' ? pinchRadius : 230;
          if (distSq < radius * radius) {
            const dist = Math.sqrt(distSq);
            const falloff = 1 - dist / radius;
            const ux = dx / dist;
            const uy = dy / dist;

            if (f.gesture === 'open') {
              const push = falloff * falloff * 1700 * strength;
              vx += (ux * push + f.vx * falloff * 2.3) * dt;
              vy += (uy * push + f.vy * falloff * 2.3) * dt;
              en = Math.min(1, en + falloff * 0.5);
            } else if (f.gesture === 'fist') {
              const ch = f.charge;
              const coreR = 26 + ch * 42;
              const pull = falloff * (950 + ch * 2000) * strength;
              const swirl = falloff * (950 * (1 + ch * 2.4)) * strength;
              const radF = dist < coreR ? (coreR - dist) * 26 : -pull;
              vx += (ux * radF - uy * swirl + f.vx * falloff * 1.4) * dt;
              vy += (uy * radF + ux * swirl + f.vy * falloff * 1.4) * dt;
              en = Math.min(1, en + falloff * (0.55 + ch * 0.45));
            } else if (f.gesture === 'pinch') {
              pinchLockedArr[i] = fIdx;
              en = 1.0;
            } else if (f.gesture === 'point') {
              vx += (-ux * falloff * 200 * strength + f.vx * falloff * 2.8) * dt;
              vy += (-uy * falloff * 200 * strength + f.vy * falloff * 2.8) * dt;
              en = Math.min(1, en + falloff * 0.75);
            }
          }
        }
      }

      if (hasBlasts) {
        for (let bIdx = 0; bIdx < pendingBlasts.length; bIdx++) {
          const b = pendingBlasts[bIdx];
          const dx = x - b.x;
          const dy = y - b.y;
          const distSq = dx * dx + dy * dy + 1;
          if (distSq < b.radius * b.radius) {
            const dist = Math.sqrt(distSq);
            const falloff = 1 - dist / b.radius;
            const power = (0.5 + b.charge * 1.5) * strength;
            const dirMult = 4.2 + b.charge * 5.0;
            const radial = (b.throwSpeed > 18 ? 110 : 280) * power * (0.45 + falloff * 0.8);
            vx += b.shootVx * dirMult * (0.35 + falloff * 0.85) + (dx / dist) * radial;
            vy += b.shootVy * dirMult * (0.35 + falloff * 0.85) + (dy / dist) * radial;
            en = 1.0;
          }
        }
      }

      vx *= 0.905;
      vy *= 0.905;

      const spSq = vx * vx + vy * vy;
      const maxSpd = this.dropBoost > 0.15 ? 1150 : 800;
      if (spSq > maxSpd * maxSpd) {
        const inv = maxSpd / Math.sqrt(spSq);
        vx *= inv;
        vy *= inv;
      }

      x += vx * dtStep;
      y += vy * dtStep;

      if (isPinchHeld) {
        const pf = forces[lockedSlot];
        const maxC = 50 + pf.pinchHold * 36;
        const cdx = x - pf.x;
        const cdy = y - pf.y;
        const cDist = Math.sqrt(cdx * cdx + cdy * cdy);
        if (cDist > maxC) {
          x = pf.x + (cdx / cDist) * maxC;
          y = pf.y + (cdy / cDist) * maxC;
          vx *= 0.4;
          vy *= 0.4;
        }
      }

      xArr[i] = x;
      yArr[i] = y;
      vxArr[i] = vx;
      vyArr[i] = vy;
      enArr[i] = en;

      if (x < -24 || x > w + 24 || y < -24 || y > h + 24) continue;

      const mdx = x - pxArr[i];
      const mdy = y - pyArr[i];
      if (mdx * mdx + mdy * mdy > 12) {
        streakBuf[streakLen++] = pxArr[i];
        streakBuf[streakLen++] = pyArr[i];
        streakBuf[streakLen++] = x;
        streakBuf[streakLen++] = y;
      }

      const drawSize = (szArr[i] * (0.85 + en * 1.15 + bandVal * 0.45 + beatEnv * 0.65)) | 0;
      if (drawSize < 2) continue;
      const half = drawSize >> 1;
      const sprIdx = Math.min(maxSpr, (en * maxSpr) | 0);
      ctx.drawImage(sprites[sprIdx], (x | 0) - half, (y | 0) - half, drawSize, drawSize);
    }

    if (streakLen > 0) {
      ctx.strokeStyle = `rgba(${this._palette.rgb}, 0.48)`;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let k = 0; k < streakLen; k += 4) {
        ctx.moveTo(streakBuf[k], streakBuf[k + 1]);
        ctx.lineTo(streakBuf[k + 2], streakBuf[k + 3]);
      }
      ctx.stroke();
    }
  }

  _renderOrbitalReactor(ctx, audio, forces, cx, cy) {
    const pal = this._palette;
    const minDim = Math.min(this.width, this.height);
    const baseR = minDim * 0.19 * this.vizScale * (1 + audio.subBass * 0.24 + audio.beat * 0.12);
    const bars = audio.bars;
    const count = 64;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Outer 360° Symmetric Frequency Bars (mirrored cleanly left/right)
    const maxBarLen = minDim * 0.23 * this.vizScale;
    const rotOffset = this.time * 0.22;

    for (let i = 0; i < count; i++) {
      // Mirror spectrum around the circle for balanced symmetry
      const bIdx = i < 32 ? i * 2 : (63 - i) * 2;
      const val = bars[Math.min(63, bIdx)];
      const ang = (i / count) * Math.PI * 2 + rotOffset;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);

      // Subtle hand proximity boost on bars near your hand!
      let handBoost = 0;
      for (const f of forces) {
        const bx = cx + ca * baseR;
        const by = cy + sa * baseR;
        const d = Math.hypot(bx - f.x, by - f.y);
        if (d < 190) handBoost = Math.max(handBoost, (1 - d / 190) * 0.55);
      }

      const len = 6 + (val + handBoost) * maxBarLen;
      const x1 = cx + ca * baseR;
      const y1 = cy + sa * baseR;
      const x2 = cx + ca * (baseR + len);
      const y2 = cy + sa * (baseR + len);

      ctx.strokeStyle = val > 0.65 ? pal.accent : (i % 2 === 0 ? pal.primary : pal.secondary);
      ctx.lineWidth = Math.max(2.2, (minDim * 0.0045) * this.vizScale);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Tiny inner counter-tick
      if (val > 0.15) {
        const ix = cx + ca * (baseR - len * 0.22);
        const iy = cy + sa * (baseR - len * 0.22);
        ctx.strokeStyle = `rgba(${pal.rgb}, 0.4)`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(ix, iy);
        ctx.stroke();
      }
    }

    // Inner Circular Live Oscilloscope Waveform
    const wave = audio.wave;
    const wLen = wave.length;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    for (let i = 0; i <= wLen; i++) {
      const idx = i % wLen;
      const ang = (i / wLen) * Math.PI * 2 - rotOffset;
      const r = baseR * 0.66 + wave[idx] * baseR * 0.36;
      const wx = cx + Math.cos(ang) * r;
      const wy = cy + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    }
    ctx.closePath();
    ctx.stroke();

    // Pulsing Bass Core Halo
    const auraR = Math.floor(baseR * (0.85 + audio.beat * 0.45));
    ctx.drawImage(this._auraSprites.primary, (cx | 0) - auraR, (cy | 0) - auraR, auraR * 2, auraR * 2);

    ctx.restore();
  }

  _renderNeonBars(ctx, audio, forces) {
    const w = this.width;
    const h = this.height;
    const cy = h * 0.54;
    const pal = this._palette;
    const bars = audio.bars;
    const peaks = audio.peaks;
    const count = 64;
    const padX = w * 0.04;
    const usableW = w - padX * 2;
    const slotW = usableW / count;
    const barW = Math.max(3, slotW * 0.66);
    const maxH = h * 0.38;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (let i = 0; i < count; i++) {
      const bx = padX + i * slotW;
      let val = bars[i];

      // Hand bends nearby equalizer bars upward!
      for (const f of forces) {
        const dx = Math.abs((bx + barW * 0.5) - f.x);
        if (dx < 160) {
          val = Math.min(1.15, val + (1 - dx / 160) * 0.35);
        }
      }

      const bh = Math.max(4, val * maxH);
      const pkY = cy - Math.max(8, peaks[i] * maxH) - 6;

      // Upper vibrant bar + subtle lower reflection
      ctx.fillStyle = val > 0.68 ? pal.accent : (i % 2 === 0 ? pal.primary : pal.secondary);
      ctx.fillRect(bx | 0, (cy - bh) | 0, barW | 0, bh | 0);

      ctx.fillStyle = `rgba(${pal.rgb}, 0.25)`;
      ctx.fillRect(bx | 0, (cy + 4) | 0, barW | 0, (bh * 0.45) | 0);

      // Glowing floating peak cap
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx | 0, pkY | 0, barW | 0, 3);
    }

    // Center glowing horizon waveform
    const wave = audio.wave;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < wave.length; i++) {
      const x = padX + (i / (wave.length - 1)) * usableW;
      const y = cy + wave[i] * h * 0.14;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.restore();
  }

  _renderLiquidWaves(ctx, audio, forces) {
    const w = this.width;
    const h = this.height;
    const cy = h * 0.5;
    const pal = this._palette;
    const wave = audio.wave;
    const len = wave.length;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    const layers = [
      { color: pal.secondary, width: 4.5, amp: h * 0.26, phase: 0, offset: -26, alpha: 0.45 },
      { color: pal.primary,   width: 3.0, amp: h * 0.22, phase: 0.7, offset: 0, alpha: 0.85 },
      { color: pal.accent,    width: 2.2, amp: h * 0.18, phase: 1.5, offset: 24, alpha: 0.75 },
      { color: '#ffffff',     width: 1.5, amp: h * 0.14, phase: 2.4, offset: 0, alpha: 0.95 }
    ];

    for (const lay of layers) {
      ctx.strokeStyle = lay.color;
      ctx.globalAlpha = lay.alpha;
      ctx.lineWidth = lay.width;
      ctx.beginPath();

      for (let i = 0; i < len; i++) {
        const u = i / (len - 1);
        const x = u * w;
        const env = Math.sin(u * Math.PI); // Taper cleanly at screen edges
        const barIdx = Math.min(63, Math.floor(u * 64));
        const freqLift = audio.bars[barIdx] * h * 0.14 * Math.sin(u * 14 + this.time * 4 + lay.phase);
        let y = cy + lay.offset + (wave[i] * lay.amp + freqLift) * env;

        // Hand magnetically bends the liquid sound ribbons!
        for (const f of forces) {
          const dx = x - f.x;
          const dy = y - f.y;
          const d = Math.hypot(dx, dy);
          if (d < 220) {
            const k = 1 - d / 220;
            y += (f.gesture === 'fist' ? -dy : (dy > 0 ? 90 : -90)) * k * 0.55;
          }
        }

        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
    ctx.restore();
  }

  _renderHyperspaceTunnel(ctx, dt, audio, forces, cx, cy) {
    const pal = this._palette;
    const maxR = Math.hypot(this.width, this.height) * 0.62 * this.vizScale;
    const speed = 0.28 + audio.bass * 0.85 + audio.beat * 0.65;
    const wave = audio.wave;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (let rIdx = 0; rIdx < this.tunnelRings.length; rIdx++) {
      const ring = this.tunnelRings[rIdx];
      ring.z += dt * speed;
      ring.rot += dt * (0.25 + audio.mids * 0.7) * (rIdx % 2 === 0 ? 1 : -1);
      if (ring.z >= 1) {
        ring.z -= 1;
        ring.pulse = audio.bass;
      }

      const depth = ring.z * ring.z; // Perspective acceleration
      const rad = 18 + depth * maxR;
      const alpha = Math.min(1, ring.z * 1.4) * (1 - ring.z * 0.45);
      const sides = 48;

      ctx.strokeStyle = rIdx % 3 === 0 ? pal.accent : (rIdx % 2 === 0 ? pal.primary : pal.secondary);
      ctx.globalAlpha = alpha * 0.85;
      ctx.lineWidth = 1.2 + depth * 2.8 + audio.beat * 1.5;

      ctx.beginPath();
      for (let s = 0; s <= sides; s++) {
        const ang = (s / sides) * Math.PI * 2 + ring.rot;
        const wSample = wave[(s * 2) % wave.length];
        const warp = 1 + wSample * 0.22 * (0.4 + audio.energy);
        const rx = cx + Math.cos(ang) * rad * warp;
        const ry = cy + Math.sin(ang) * rad * warp;
        if (s === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
      }
      ctx.closePath();
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
    ctx.restore();
  }

  _renderCosmosPulse(ctx, audio, cx, cy) {
    const auraR = Math.floor(60 + audio.subBass * 180 + audio.beat * 120);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(this._auraSprites.primary, (cx | 0) - auraR, (cy | 0) - auraR, auraR * 2, auraR * 2);
    ctx.restore();
  }

  _renderHandAuras(ctx, forces, audio) {
    const pal = this._palette;
    for (let i = 0; i < forces.length; i++) {
      const f = forces[i];
      const ch = f.charge || 0;
      const beatPulse = 1 + audio.beat * 0.25;
      const outerR = ((
        f.gesture === 'open' ? 68 :
        f.gesture === 'fist' ? (36 + ch * 60) :
        f.gesture === 'pinch' ? (24 + f.pinchHold * 22) : 38
      ) * beatPulse) | 0;

      const spr = this._auraSprites[f.gesture] || this._auraSprites.primary;
      ctx.drawImage(spr, (f.x | 0) - outerR, (f.y | 0) - outerR, outerR * 2, outerR * 2);

      ctx.strokeStyle = f.gesture === 'fist' ? '#fda4af' : pal.primary;
      ctx.lineWidth = 1.5 + ch * 1.2;
      ctx.beginPath();
      ctx.arc(f.x, f.y, outerR * 0.54, 0, Math.PI * 2);
      ctx.stroke();

      if (f.gesture === 'fist' && ch > 0.05) {
        const spin = this.time * (3 + ch * 16);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(f.x, f.y, outerR * 0.78, spin, spin + Math.PI * 2 * ch);
        ctx.stroke();
      }

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(f.x, f.y, 3 + ch * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
