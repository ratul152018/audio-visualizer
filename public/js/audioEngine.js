/**
 * AudioEngine — Real-Time PC System Audio + Microphone + Demo Pulse Analyzer
 * Captures PC audio via getDisplayMedia (systemAudio: 'include') with zero video overhead,
 * computes 64-band log-spaced spectrum, waveform, sub-bass/bass/mid/high bands, and dynamic beat detection.
 */

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.analyser = null;
    this.sourceNode = null;
    this.stream = null;
    this.mode = 'idle'; // 'idle' | 'system' | 'mic' | 'file' | 'remote' | 'demo'
    this.gain = 1.25;
    this.audioEl = null;
    this.eventSource = null;
    this._remoteUpdatedMs = 0;
    this._lastPushMs = 0;

    this.barCount = 64;
    this.waveCount = 128;

    this.freqData = new Uint8Array(512);
    this.timeData = new Uint8Array(512);

    // Public reactive output consumed by VisualizerEngine every frame
    this.bars = new Float32Array(this.barCount);
    this.peaks = new Float32Array(this.barCount);
    this.wave = new Float32Array(this.waveCount);

    this.subBass = 0;
    this.bass = 0;
    this.mids = 0;
    this.highs = 0;
    this.energy = 0;
    this.beat = 0;        // 0..1 sharp impulse on kick
    this.isBeatFrame = false;
    this.drop = 0;        // 0..1 massive impulse on heavy bass drops
    this.isDropFrame = false;
    this.bpm = 120;       // Live estimated BPM from beat intervals
    this.speedMult = 1.0; // Dynamic visual speed multiplier driven by BPM + energy + drops
    this.bpmPhase = 0;    // Continuous 0..2PI oscillator locked to live BPM
    this.bpmShakeX = 0;   // Live BPM-driven micro-shake X (px)
    this.bpmShakeY = 0;   // Live BPM-driven micro-shake Y (px)
    this.bpmShakeRot = 0; // Live BPM-driven micro-tilt (deg)

    this._avgBass = 0.08;
    this._slowBass = 0.12;
    this._slowEnergy = 0.12;
    this._lastBeatMs = 0;
    this._lastDropMs = 0;
    this._beatIntervals = [];
    this._demoPhase = 0;
    this._demoBeatCount = 0;
    this.onEnded = null;
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 1024;
      this.analyser.smoothingTimeConstant = 0.76;
      this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
      this.timeData = new Uint8Array(this.analyser.fftSize);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  /**
   * Captures PC system audio (Spotify, YouTube, VLC, Games, Browser Tabs)
   * Stops the video track immediately so zero screen-capture overhead remains.
   */
  async startSystemAudio() {
    this.stop();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      throw new Error('PC audio capture is not supported in this browser. Try Chrome or Edge.');
    }

    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: { width: 1, height: 1, frameRate: 1 },
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false
      },
      systemAudio: 'include',
      preferCurrentTab: false
    });

    const audioTracks = stream.getAudioTracks();
    // Immediately stop dummy video tracks so there is zero screen capture load
    stream.getVideoTracks().forEach((t) => t.stop());

    if (!audioTracks || audioTracks.length === 0) {
      stream.getTracks().forEach((t) => t.stop());
      throw new Error('No audio shared! Please select Entire Screen (or a Tab) and check "Share system audio".');
    }

    this._ensureContext();
    this.stream = new MediaStream(audioTracks);
    this.sourceNode = this.ctx.createMediaStreamSource(this.stream);
    this.sourceNode.connect(this.analyser);
    this.mode = 'system';

    audioTracks[0].addEventListener('ended', () => {
      this.stop();
      if (typeof this.onEnded === 'function') this.onEnded();
    });

    return true;
  }

  async startMicAudio() {
    this.stop();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Microphone API is unavailable.');
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false
      },
      video: false
    });

    this._ensureContext();
    this.stream = stream;
    this.sourceNode = this.ctx.createMediaStreamSource(stream);
    this.sourceNode.connect(this.analyser);
    this.mode = 'mic';
    return true;
  }

  /**
   * Plays a local audio file (MP3/M4A/WAV) selected from Phone or PC!
   * Works 100% on iOS Safari & Android Chrome over plain HTTP.
   */
  async startFileAudio(file) {
    this.stop();
    this._ensureContext();

    const url = URL.createObjectURL(file);
    const el = new Audio();
    el.src = url;
    el.crossOrigin = 'anonymous';
    el.loop = true;
    el.playsInline = true;

    this.audioEl = el;
    this.audioElUrl = url;
    this.sourceNode = this.ctx.createMediaElementSource(el);
    this.sourceNode.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
    await el.play();
    this.mode = 'file';
    return file.name;
  }

  /**
   * Connects a Phone/Tablet to live audio frequencies streamed from the PC over local Wi-Fi!
   */
  startRemotePcSync() {
    this.stop();
    this.mode = 'remote';
    const es = new EventSource('/api/audio-stream');
    this.eventSource = es;

    es.onmessage = (evt) => {
      try {
        const d = JSON.parse(evt.data);
        this._remoteUpdatedMs = performance.now();
        if (Array.isArray(d.b)) {
          for (let i = 0; i < this.barCount && i < d.b.length; i++) {
            const v = d.b[i] / 255;
            this.bars[i] = this.bars[i] * 0.3 + v * 0.7;
            if (this.bars[i] > this.peaks[i]) this.peaks[i] = this.bars[i];
          }
        }
        if (Array.isArray(d.w)) {
          const ratio = this.waveCount / d.w.length;
          for (let i = 0; i < this.waveCount; i++) {
            const src = d.w[Math.min(d.w.length - 1, Math.floor(i / ratio))];
            this.wave[i] = (src - 128) / 100;
          }
        }
        this.subBass = d.sb || 0;
        this.bass = d.bs || 0;
        this.mids = d.md || 0;
        this.highs = d.hi || 0;
        this.energy = d.en || 0;
        this.bpm = d.bpm || 120;
        this.speedMult = d.sp || 1.0;
        if (d.bt) {
          this.beat = Math.max(this.beat, d.bt);
          this.isBeatFrame = true;
        }
        if (d.dr) {
          this.drop = 1.0;
          this.isDropFrame = true;
        }
      } catch (_) {}
    };
  }

  startDemoMode() {
    this.stop();
    this.mode = 'demo';
  }

  stop() {
    if (this.eventSource) {
      try { this.eventSource.close(); } catch (_) {}
      this.eventSource = null;
    }
    if (this.audioEl) {
      try {
        this.audioEl.pause();
        this.audioEl.src = '';
      } catch (_) {}
      if (this.audioElUrl) URL.revokeObjectURL(this.audioElUrl);
      this.audioEl = null;
      this.audioElUrl = null;
    }
    if (this.sourceNode) {
      try { this.sourceNode.disconnect(); } catch (_) {}
      this.sourceNode = null;
    }
    if (this.analyser) {
      try { this.analyser.disconnect(); } catch (_) {}
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    this.mode = 'idle';
  }

  setGain(val) {
    this.gain = val;
  }

  update(dt, nowMs) {
    this.isBeatFrame = false;
    this.isDropFrame = false;
    this.beat *= Math.pow(0.06, dt); // Fast punchy beat decay
    this.drop *= Math.pow(0.09, dt); // Dramatic drop bloom decay

    if (this.mode === 'system' || this.mode === 'mic' || this.mode === 'file') {
      this._updateLiveAnalyser(dt, nowMs);
      // When PC captures System Audio, broadcast compact frames (~25 FPS) so phones on Wi-Fi dance in sync!
      if (this.mode === 'system' && (nowMs - this._lastPushMs) >= 40) {
        this._lastPushMs = nowMs;
        this._pushFrameToServer();
      }
    } else if (this.mode === 'remote') {
      for (let i = 0; i < this.barCount; i++) {
        this.peaks[i] = Math.max(this.bars[i], Math.max(0, this.peaks[i] - dt * 0.55));
      }
      if (performance.now() - this._remoteUpdatedMs > 2500) {
        this._updateIdleBreath(dt);
      }
    } else if (this.mode === 'demo') {
      this._updateDemoBeat(dt, nowMs);
    } else {
      this._updateIdleBreath(dt);
    }

    // Continuous BPM-locked oscillation + rhythmic micro-shake amplitude for ALL elements
    const bps = Math.max(1.0, this.bpm / 60);
    this.bpmPhase = (this.bpmPhase + dt * bps * Math.PI * 2) % (Math.PI * 2);
    const activeLevel = this.mode === 'idle' ? 0 : Math.min(1.5, this.energy * 0.9 + this.bass * 0.65);
    const tempoScale = Math.max(0.5, (this.bpm - 60) / 85); // Faster BPM -> stronger shake!
    const shakeAmp = activeLevel * tempoScale * (2.6 + this.beat * 6.5 + this.drop * 14.0);

    if (shakeAmp > 0.08) {
      // Crisp BPM-synced harmonic shake + high-energy micro-tremor on kicks & drops
      const beatWave = Math.sin(this.bpmPhase * 2);
      const kickJitter = (this.beat * 0.6 + this.drop * 1.4);
      this.bpmShakeX = (Math.cos(this.bpmPhase * 3) * 0.55 + (Math.random() - 0.5) * kickJitter) * shakeAmp;
      this.bpmShakeY = (beatWave * 0.7 + (Math.random() - 0.5) * kickJitter) * shakeAmp;
      this.bpmShakeRot = Math.sin(this.bpmPhase) * Math.min(2.6, shakeAmp * 0.09);
    } else {
      this.bpmShakeX *= 0.8;
      this.bpmShakeY *= 0.8;
      this.bpmShakeRot *= 0.8;
    }
  }

  _pushFrameToServer() {
    const b = new Array(this.barCount);
    for (let i = 0; i < this.barCount; i++) b[i] = Math.min(255, (this.bars[i] * 255) | 0);
    const w = new Array(32);
    for (let i = 0; i < 32; i++) w[i] = Math.max(0, Math.min(255, ((this.wave[i * 4] * 100) + 128) | 0));
    const payload = JSON.stringify({
      b, w,
      sb: Math.round(this.subBass * 100) / 100,
      bs: Math.round(this.bass * 100) / 100,
      md: Math.round(this.mids * 100) / 100,
      hi: Math.round(this.highs * 100) / 100,
      en: Math.round(this.energy * 100) / 100,
      bpm: this.bpm,
      sp: Math.round(this.speedMult * 100) / 100,
      bt: this.isBeatFrame ? Math.round(this.beat * 100) / 100 : 0,
      dr: this.isDropFrame ? 1 : 0
    });
    fetch('/api/sync-audio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true
    }).catch(() => {});
  }

  _updateLiveAnalyser(dt, nowMs) {
    if (!this.analyser) return;
    this.analyser.getByteFrequencyData(this.freqData);
    this.analyser.getByteTimeDomainData(this.timeData);

    const bins = this.freqData.length; // 512 bins
    const g = this.gain;

    // 64 logarithmically spaced frequency bands (balanced bass -> highs)
    const minBin = 1;
    const maxBin = Math.min(bins - 1, 360);
    const logRatio = Math.log(maxBin / minBin);

    for (let i = 0; i < this.barCount; i++) {
      const f0 = Math.floor(minBin * Math.exp((i / this.barCount) * logRatio));
      const f1 = Math.max(f0 + 1, Math.floor(minBin * Math.exp(((i + 1) / this.barCount) * logRatio)));
      let sum = 0;
      let cnt = 0;
      for (let b = f0; b < f1 && b < bins; b++) {
        sum += this.freqData[b];
        cnt++;
      }
      // Subtle treble lift so highs look crisp alongside heavy bass
      const trebleLift = 0.85 + (i / this.barCount) * 0.55;
      const raw = Math.min(1, ((sum / Math.max(1, cnt)) / 255) * g * trebleLift);
      this.bars[i] = this.bars[i] * 0.35 + raw * 0.65;

      if (this.bars[i] > this.peaks[i]) {
        this.peaks[i] = this.bars[i];
      } else {
        this.peaks[i] = Math.max(0, this.peaks[i] - dt * 0.55);
      }
    }

    // Sub-bass, bass, mids, highs summary bands
    let sb = 0, bs = 0, md = 0, hi = 0;
    for (let i = 0; i < 6; i++) sb += this.bars[i];
    for (let i = 4; i < 16; i++) bs += this.bars[i];
    for (let i = 16; i < 40; i++) md += this.bars[i];
    for (let i = 40; i < 64; i++) hi += this.bars[i];

    this.subBass = sb / 6;
    this.bass = bs / 12;
    this.mids = md / 24;
    this.highs = hi / 24;
    this.energy = this.subBass * 0.35 + this.bass * 0.3 + this.mids * 0.22 + this.highs * 0.13;

    // Dynamic beat detection (snappy response for hip-hop, EDM, pop kicks & drops)
    const kickLevel = this.subBass * 0.65 + this.bass * 0.35;
    this._avgBass = this._avgBass * 0.93 + kickLevel * 0.07;
    this._slowBass = this._slowBass * 0.985 + kickLevel * 0.015;
    this._slowEnergy = this._slowEnergy * 0.985 + this.energy * 0.015;

    if (kickLevel > Math.max(0.18, this._avgBass * 1.22) && (nowMs - this._lastBeatMs) > 100) {
      const interval = nowMs - this._lastBeatMs;
      if (interval >= 260 && interval <= 1100) {
        this._beatIntervals.push(interval);
        if (this._beatIntervals.length > 6) this._beatIntervals.shift();
        const avgInt = this._beatIntervals.reduce((a, b) => a + b, 0) / this._beatIntervals.length;
        const estBpm = Math.max(68, Math.min(185, Math.round(60000 / avgInt)));
        this.bpm = Math.round(this.bpm * 0.72 + estBpm * 0.28);
      }
      this._lastBeatMs = nowMs;
      this.beat = Math.min(1, kickLevel * 1.35);
      this.isBeatFrame = true;
    }

    // True BEAT DROP detector: sudden heavy sub-bass / energy surge over the rolling baseline
    const isHeavyDrop =
      kickLevel > 0.36 &&
      (kickLevel > this._slowBass * 1.40 || this.energy > this._slowEnergy * 1.40) &&
      (nowMs - this._lastDropMs) > 1800;

    if (isHeavyDrop) {
      this._lastDropMs = nowMs;
      this.drop = 1.0;
      this.isDropFrame = true;
    }

    // Dynamic visual speed scales smoothly with live BPM + track intensity + beat drops!
    const bpmFactor = Math.max(0.55, Math.min(1.9, this.bpm / 112));
    const energyFactor = 0.52 + this.energy * 1.55 + this.bass * 0.55 + this.drop * 1.1;
    const targetSpeed = Math.max(0.45, Math.min(3.2, bpmFactor * energyFactor));
    this.speedMult += (targetSpeed - this.speedMult) * Math.min(1, dt * 4.5);

    // Downsampled oscilloscope waveform (-1..1)
    const step = this.timeData.length / this.waveCount;
    for (let i = 0; i < this.waveCount; i++) {
      const idx = Math.floor(i * step);
      const v = ((this.timeData[idx] - 128) / 128) * g;
      this.wave[i] = Math.max(-1.2, Math.min(1.2, v));
    }
  }

  _updateDemoBeat(dt, nowMs) {
    // Simulated 124 BPM electronic pulse so user can preview visuals without playing music
    this._demoPhase += dt * (124 / 60) * Math.PI * 2;
    const beatCycle = (this._demoPhase % (Math.PI * 2)) / (Math.PI * 2);
    const kick = Math.pow(Math.max(0, 1 - beatCycle * 3.4), 2.2);
    const snareCycle = ((this._demoPhase + Math.PI) % (Math.PI * 2)) / (Math.PI * 2);
    const snare = Math.pow(Math.max(0, 1 - snareCycle * 5.0), 2.0) * 0.65;

    if (beatCycle < 0.08 && (nowMs - this._lastBeatMs) > 340) {
      this._lastBeatMs = nowMs;
      this.beat = 0.92;
      this.isBeatFrame = true;
      this.bpm = 124;
      this._demoBeatCount++;
      if (this._demoBeatCount % 8 === 0) {
        this.drop = 1.0;
        this.isDropFrame = true;
      }
    }
    this.speedMult = 0.9 + this.energy * 1.1 + this.drop * 1.1;

    for (let i = 0; i < this.barCount; i++) {
      const n = i / this.barCount;
      const bassEnv = Math.exp(-n * 4.5) * kick * 0.95;
      const midEnv = Math.exp(-Math.pow((n - 0.38) * 4.5, 2)) * (0.28 + snare * 0.6 + Math.sin(this._demoPhase * 0.5 + i * 0.3) * 0.22);
      const hiEnv = Math.exp(-Math.pow((n - 0.78) * 5, 2)) * (0.15 + Math.abs(Math.sin(this._demoPhase * 2 + i * 0.7)) * 0.45);
      const val = Math.min(1, (bassEnv + midEnv + hiEnv) * this.gain * 0.85);
      this.bars[i] = this.bars[i] * 0.4 + val * 0.6;
      this.peaks[i] = Math.max(this.bars[i], Math.max(0, this.peaks[i] - dt * 0.5));
    }

    this.subBass = kick * 0.85;
    this.bass = kick * 0.75 + 0.12;
    this.mids = 0.25 + snare * 0.55;
    this.highs = 0.2 + Math.abs(Math.sin(this._demoPhase * 2)) * 0.35;
    this.energy = (this.subBass + this.bass + this.mids + this.highs) * 0.25;

    for (let i = 0; i < this.waveCount; i++) {
      const u = (i / this.waveCount) * Math.PI * 2;
      this.wave[i] =
        Math.sin(u * 2 + this._demoPhase * 2) * kick * 0.55 +
        Math.sin(u * 6 - this._demoPhase * 3) * (0.16 + snare * 0.3);
    }
  }

  _updateIdleBreath(dt) {
    this._demoPhase += dt * 1.4;
    for (let i = 0; i < this.barCount; i++) {
      const target = 0.05 + Math.sin(this._demoPhase + i * 0.22) * 0.035;
      this.bars[i] = this.bars[i] * 0.85 + Math.max(0.02, target) * 0.15;
      this.peaks[i] = Math.max(this.bars[i], Math.max(0, this.peaks[i] - dt * 0.4));
    }
    this.subBass *= 0.9;
    this.bass *= 0.9;
    this.mids *= 0.9;
    this.highs *= 0.9;
    this.energy = 0.06;
    this.speedMult += (0.55 - this.speedMult) * 0.1;
    for (let i = 0; i < this.waveCount; i++) {
      const u = (i / this.waveCount) * Math.PI * 4;
      this.wave[i] = Math.sin(u + this._demoPhase) * 0.04;
    }
  }
}
