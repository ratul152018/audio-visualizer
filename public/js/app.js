import { AudioEngine } from './audioEngine.js?v=21';
import { VisualizerEngine } from './visualizerEngine.js?v=21';
import { ALL_MODES } from './extraModes.js?v=21';
import { LyricsEngine } from './lyricsEngine.js?v=21';

class AudioVisualizerApp {
  constructor() {
    this.stageEl = document.getElementById('vizStage');
    this.eqBars = Array.from(document.querySelectorAll('#miniEq span'));

    this.audio = new AudioEngine();
    this.viz = new VisualizerEngine(this.stageEl);
    this.lyrics = new LyricsEngine();
    this.lyrics.onLineChange = () => {
      this.viz.triggerLyricLinePulse();
    };
    this.lyrics.onWordChange = () => {
      if (this.lyricMode === 'wordimpact' || this.viz.config.mode === 'wordimpact') {
        this.viz.triggerWordBurst();
      }
    };
    this.lyrics.start();

    this.bpmShakeEnabled = true;
    this.lyricMode = 'box'; // 'box' | 'wordimpact' | 'active' | 'floral' | 'off'
    this._modeIndex = 0;
    this.isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getDisplayMedia !== 'function';

    // Smooth mouse interaction (hover to warp waves/particles, hold to charge & release blast)
    this.pointer = {
      active: false,
      x: 0.5,
      y: 0.5,
      targetX: 0.5,
      targetY: 0.5,
      vx: 0,
      vy: 0,
      peakVx: 0,
      peakVy: 0,
      down: false
    };

    this.viz.onPaletteChange = (key) => {
      document.querySelectorAll('#rowPalette .swatch').forEach((b) => {
        b.classList.toggle('active', b.dataset.val === key);
      });
    };

    this.audio.onEnded = () => {
      this._syncAudioButtons();
      this._showToast('PC audio share stopped.');
    };

    this._lastTime = performance.now();
    this._bindUI();
    this._bindPointer();
    this._bootstrapMobileAndLan();
    this._loop(performance.now());
  }

  async _bootstrapMobileAndLan() {
    // On mobile phones, replace desktop-only "Capture PC Audio" with "Play Song" button!
    if (this.isMobile) {
      document.getElementById('btnPcAudio')?.classList.add('hidden');
      document.getElementById('btnPlayFile')?.classList.remove('hidden');
      const tip = document.querySelector('#tipBanner span');
      if (tip) {
        tip.innerHTML = 'Tap <strong>Play Song</strong> (MP3/audio on phone), tap <strong>Mic</strong> to hear phone speakers, or swipe left/right to switch modes.';
      }
      // Lighter default particle density on phones for locked 60 FPS
      this.viz.setConfig({ particleCount: 160 });
      const pSlider = document.getElementById('sliderParticles');
      const pVal = document.getElementById('valParticles');
      if (pSlider) pSlider.value = '160';
      if (pVal) pVal.textContent = '160';
    }

    try {
      const res = await fetch('/api/status');
      const info = await res.json();
      const linkBox = document.getElementById('phoneLinkBox');
      if (linkBox && info.lanUrls && info.lanUrls.length > 0) {
        const httpsNote = info.httpsUrl ? `<br/>Phone Mic (HTTPS): ${info.httpsUrl}` : '';
        linkBox.innerHTML = `Phone Wi-Fi URL: ${info.lanUrls[0]}${httpsNote}`;
      }
      // If opened on a phone while PC is streaming live audio, auto-connect smoothly!
      if (this.isMobile && info.pcAudioStreaming && this.audio.mode === 'idle') {
        this.audio.startRemotePcSync();
        this._syncAudioButtons();
      }
    } catch (_) {}
  }

  _syncAudioButtons() {
    const mode = this.audio.mode;
    const btnPc = document.getElementById('btnPcAudio');
    const btnPlayFile = document.getElementById('btnPlayFile');
    const btnFileDrawer = document.getElementById('btnFileDrawer');
    const btnSyncPc = document.getElementById('btnSyncPc');
    const btnMic = document.getElementById('btnMic');
    const btnDemo = document.getElementById('btnDemo');
    const sub = document.getElementById('audioStatusText');
    const dot = document.getElementById('statusDot');

    btnPc?.classList.toggle('active', mode === 'system');
    if (btnPc) btnPc.textContent = mode === 'system' ? 'PC Audio Live' : 'Capture PC Audio';
    btnPlayFile?.classList.toggle('active', mode === 'file');
    btnFileDrawer?.classList.toggle('active', mode === 'file');
    btnSyncPc?.classList.toggle('active', mode === 'remote');
    btnMic?.classList.toggle('active', mode === 'mic');
    btnDemo?.classList.toggle('active', mode === 'demo');
    dot?.classList.toggle('live', mode !== 'idle');

    if (mode === 'system') sub.textContent = 'PC System Audio Live';
    else if (mode === 'file') sub.textContent = `Playing: ${this._currentFileName || 'Audio File'}`;
    else if (mode === 'remote') sub.textContent = 'Synced to PC Audio';
    else if (mode === 'mic') sub.textContent = 'Microphone Live';
    else if (mode === 'demo') sub.textContent = 'Demo Beat Active';
    else sub.textContent = this.isMobile ? 'Tap Play Song or Mic' : 'No Audio · Click Capture PC Audio';

    if (mode !== 'idle') {
      document.getElementById('tipBanner').classList.add('hidden');
    }
  }

  _bindUI() {
    const btnPc = document.getElementById('btnPcAudio');
    const btnMic = document.getElementById('btnMic');
    const btnDemo = document.getElementById('btnDemo');
    const btnStopAudio = document.getElementById('btnStopAudio');
    const btnControls = document.getElementById('btnControls');
    const btnCloseDrawer = document.getElementById('btnCloseDrawer');
    const drawer = document.getElementById('controlsDrawer');

    // Capture PC Audio
    btnPc.addEventListener('click', async () => {
      if (this.audio.mode === 'system') {
        this.audio.stop();
        this._syncAudioButtons();
        return;
      }
      try {
        await this.audio.startSystemAudio();
        this._syncAudioButtons();
        this.viz.triggerShockwave(window.innerWidth * 0.5, window.innerHeight * 0.5, 1.4);
      } catch (err) {
        if (err && err.name !== 'NotAllowedError') {
          this._showToast(err.message || 'Could not capture PC audio.');
        }
        this._syncAudioButtons();
      }
    });

    // Local Phone / PC Song File Picker (MP3, M4A, WAV, OGG)
    const fileInput = document.getElementById('inputAudioFile');
    const openFilePicker = () => fileInput.click();
    document.getElementById('btnPlayFile')?.addEventListener('click', openFilePicker);
    document.getElementById('btnFileDrawer')?.addEventListener('click', openFilePicker);

    fileInput.addEventListener('change', async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        this._currentFileName = file.name.replace(/\.[^.]+$/, '');
        await this.audio.startFileAudio(file);
        this._syncAudioButtons();
        this.viz.triggerShockwave(window.innerWidth * 0.5, window.innerHeight * 0.5, 1.4);
      } catch (err) {
        this._showToast(err.message || 'Could not play audio file.');
      } finally {
        fileInput.value = '';
      }
    });

    // Wireless Sync to PC Audio (for phones on the same Wi-Fi)
    document.getElementById('btnSyncPc')?.addEventListener('click', () => {
      if (this.audio.mode === 'remote') {
        this.audio.stop();
      } else {
        this.audio.startRemotePcSync();
      }
      this._syncAudioButtons();
    });

    // Microphone Input (works on HTTPS on phones to hear phone speakers!)
    btnMic.addEventListener('click', async () => {
      if (this.audio.mode === 'mic') {
        this.audio.stop();
        this._syncAudioButtons();
        return;
      }
      try {
        await this.audio.startMicAudio();
        this._syncAudioButtons();
      } catch (err) {
        const isInsecure = location.protocol !== 'https:' && location.hostname !== 'localhost' && location.hostname !== '127.0.0.1';
        this._showToast(
          isInsecure
            ? `Phone Mic requires HTTPS! Open https://${location.hostname}:3443 (or tap Play Song).`
            : (err.message || 'Microphone access denied.')
        );
      }
    });

    // Demo Beat
    btnDemo.addEventListener('click', () => {
      if (this.audio.mode === 'demo') this.audio.stop();
      else this.audio.startDemoMode();
      this._syncAudioButtons();
    });

    btnStopAudio.addEventListener('click', () => {
      this.audio.stop();
      this._syncAudioButtons();
    });

    // Live Lyrics Button cycles smoothly through all lyrics display options!
    const btnLyrics = document.getElementById('btnLyrics');
    btnLyrics.addEventListener('click', () => this._cycleLyricMode());

    const updateOffsetLabel = (val) => {
      document.getElementById('valLyricsOffset').textContent = `${val > 0 ? '+' : ''}${val.toFixed(1)}s`;
    };
    document.getElementById('btnSyncBack').addEventListener('click', () => updateOffsetLabel(this.lyrics.nudgeOffset(-0.5)));
    document.getElementById('btnSyncReset').addEventListener('click', () => updateOffsetLabel(this.lyrics.resetOffset()));
    document.getElementById('btnSyncFwd').addEventListener('click', () => updateOffsetLabel(this.lyrics.nudgeOffset(0.5)));

    document.getElementById('btnBpmShake').addEventListener('click', (e) => {
      this.bpmShakeEnabled = !this.bpmShakeEnabled;
      this.viz.setConfig({ bpmShakeEnabled: this.bpmShakeEnabled });
      e.currentTarget.classList.toggle('active', this.bpmShakeEnabled);
      if (!this.bpmShakeEnabled) {
        document.documentElement.style.setProperty('--bpm-x', '0px');
        document.documentElement.style.setProperty('--bpm-y', '0px');
        document.documentElement.style.setProperty('--bpm-rot', '0deg');
        document.documentElement.style.setProperty('--bpm-ui-x', '0px');
        document.documentElement.style.setProperty('--bpm-ui-y', '0px');
      }
    });

    const searchInput = document.getElementById('inputLyricSearch');
    const runSearch = () => {
      if (searchInput.value.trim()) this.lyrics.manualSearch(searchInput.value);
    };
    document.getElementById('btnLyricSearch').addEventListener('click', runSearch);
    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') runSearch();
      e.stopPropagation();
    });

    // Controls Drawer
    const toggleDrawer = (force) => {
      const open = typeof force === 'boolean' ? force : !drawer.classList.contains('open');
      drawer.classList.toggle('open', open);
      btnControls.classList.toggle('active', open);
    };
    btnControls.addEventListener('click', () => toggleDrawer());
    btnCloseDrawer.addEventListener('click', () => toggleDrawer(false));

    document.getElementById('btnFullscreen').addEventListener('click', () => {
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
    });

    document.getElementById('btnDismissTip').addEventListener('click', () => {
      document.getElementById('tipBanner').classList.add('hidden');
    });

    // Populate all 36 visual mode chips
    const gridMode = document.getElementById('gridMode');
    gridMode.innerHTML = '';
    ALL_MODES.forEach((m, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `mode-chip${idx === 0 ? ' active' : ''}`;
      btn.dataset.val = m.id;
      btn.textContent = m.label;
      btn.addEventListener('click', () => this._selectModeByIndex(idx));
      gridMode.appendChild(btn);
    });

    document.getElementById('btnPrevMode').addEventListener('click', () => {
      this._selectModeByIndex((this._modeIndex - 1 + ALL_MODES.length) % ALL_MODES.length);
    });
    document.getElementById('btnNextMode').addEventListener('click', () => {
      this._selectModeByIndex((this._modeIndex + 1) % ALL_MODES.length);
    });
    document.getElementById('btnRandomMode').addEventListener('click', () => {
      let next = Math.floor(Math.random() * ALL_MODES.length);
      if (next === this._modeIndex) next = (next + 1) % ALL_MODES.length;
      this._selectModeByIndex(next);
    });

    // Palette Swatches
    document.querySelectorAll('#rowPalette .swatch').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#rowPalette .swatch').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.viz.setConfig({ palette: btn.dataset.val });
      });
    });

    // Sliders
    document.getElementById('sliderGain').addEventListener('input', (e) => {
      const v = parseFloat(e.target.value);
      document.getElementById('valGain').textContent = `${v.toFixed(1)}x`;
      this.audio.setGain(v);
    });
    document.getElementById('sliderParticles').addEventListener('input', (e) => {
      const v = parseInt(e.target.value, 10);
      document.getElementById('valParticles').textContent = `${v}`;
      this.viz.setConfig({ particleCount: v });
    });

    document.getElementById('btnReset').addEventListener('click', () => this.viz.resetView());

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
      if (e.key === 'f' || e.key === 'F') {
        if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
        else document.exitFullscreen?.().catch(() => {});
      } else if (e.key === 'h' || e.key === 'H') {
        document.body.classList.toggle('hud-hidden');
      } else if (e.key === 'l' || e.key === 'L') {
        this._cycleLyricMode();
      } else if (e.key === 'ArrowRight') {
        this._selectModeByIndex((this._modeIndex + 1) % ALL_MODES.length);
      } else if (e.key === 'ArrowLeft') {
        this._selectModeByIndex((this._modeIndex - 1 + ALL_MODES.length) % ALL_MODES.length);
      } else if (e.key === ' ') {
        e.preventDefault();
        let next = Math.floor(Math.random() * ALL_MODES.length);
        if (next === this._modeIndex) next = (next + 1) % ALL_MODES.length;
        this._selectModeByIndex(next);
      }
    });
  }

  _selectModeByIndex(idx) {
    this._modeIndex = idx;
    const m = ALL_MODES[idx];
    this.viz.setConfig({ mode: m.id });
    document.querySelectorAll('#gridMode .mode-chip').forEach((b) => {
      b.classList.toggle('active', b.dataset.val === m.id);
    });

    const isWordImpactStage = m.id === 'wordimpact';
    const isFloral = m.id === 'floral';

    if (isWordImpactStage) {
      this._applyLyricMode('wordimpact');
    } else if (isFloral) {
      this._applyLyricMode('floral');
    } else if (this.lyricMode === 'floral') {
      this._applyLyricMode('box');
    } else {
      this._applyLyricMode(this.lyricMode);
    }

    this._setModeHUD(`${idx + 1} / ${ALL_MODES.length} · ${m.label.toUpperCase()}`, '#22d3ee');
    this.viz.triggerShockwave(window.innerWidth * 0.5, window.innerHeight * 0.5, 1.1);
  }

  _cycleLyricMode() {
    const isFloral = this.viz.config.mode === 'floral';
    const cycle = isFloral
      ? ['floral', 'box', 'wordimpact', 'active', 'plain', 'off']
      : ['box', 'wordimpact', 'active', 'plain', 'off'];
    const curIdx = cycle.indexOf(this.lyricMode);
    const nextMode = cycle[(curIdx + 1) % cycle.length];
    this._applyLyricMode(nextMode);
  }

  _applyLyricMode(mode) {
    this.lyricMode = mode;

    const overlay = document.getElementById('lyricsOverlay');
    const btnLyrics = document.getElementById('btnLyrics');

    const showDomOverlay = mode === 'box' || mode === 'active' || mode === 'plain' || mode === 'floral';
    const showWordImpact = mode === 'wordimpact';

    this.lyrics.setEnabled(showDomOverlay);
    this.lyrics.setFloralCenter(mode === 'floral');
    this.lyrics.setWordHighlight(mode !== 'plain');
    this.viz.setConfig({ wordImpactOverlay: showWordImpact });

    overlay.classList.toggle('bottom-active-only', mode === 'active' || mode === 'plain');

    const labels = {
      box:        'Lyrics: Box',
      wordimpact: 'Lyrics: Word Impact',
      active:     'Lyrics: Active Line',
      plain:      'Lyrics: Plain Line',
      floral:     'Lyrics: Floral',
      off:        'Lyrics: Off'
    };

    btnLyrics.textContent = labels[mode] || 'Lyrics';
    btnLyrics.classList.toggle('active', mode !== 'off');
  }

  _bindPointer() {
    const stage = this.stageEl;
    const update = (cx, cy) => {
      const nx = cx / Math.max(1, window.innerWidth);
      const ny = cy / Math.max(1, window.innerHeight);
      if (!this.pointer.active) {
        this.pointer.x = nx;
        this.pointer.y = ny;
      }
      this.pointer.targetX = nx;
      this.pointer.targetY = ny;
      this.pointer.active = true;
    };

    let downAt = 0;
    let downX = 0;
    let downY = 0;
    stage.addEventListener('pointermove', (e) => update(e.clientX, e.clientY));
    stage.addEventListener('pointerdown', (e) => {
      update(e.clientX, e.clientY);
      this.pointer.down = true;
      downAt = performance.now();
      downX = e.clientX;
      downY = e.clientY;
    });
    stage.addEventListener('pointerup', (e) => {
      const elapsed = performance.now() - downAt;
      const dx = e.clientX - downX;
      const dy = e.clientY - downY;

      // Mobile Swipe Left / Right switches visualizer mode!
      if (elapsed < 450 && Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0) {
          this._selectModeByIndex((this._modeIndex + 1) % ALL_MODES.length);
        } else {
          this._selectModeByIndex((this._modeIndex - 1 + ALL_MODES.length) % ALL_MODES.length);
        }
        return;
      }

      // Quick tap / click anywhere on the canvas cycles the color palette with a sweeping wave!
      if (e.button === 0 && elapsed < 300 && Math.hypot(dx, dy) < 20) {
        this.viz.cyclePaletteWithWave(e.clientX, e.clientY);
      }
    });
    window.addEventListener('pointerup', () => { this.pointer.down = false; });
    stage.addEventListener('pointerleave', () => {
      this.pointer.active = false;
      this.pointer.down = false;
    });
  }

  _setModeHUD(label, color) {
    const el = document.getElementById('gestureLabel');
    const dot = document.getElementById('gestureDot');
    if (el.textContent !== label) {
      el.textContent = label;
      dot.style.background = color;
    }
  }

  _showToast(msg) {
    const el = document.getElementById('errorToast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => el.classList.add('hidden'), 5000);
  }

  _loop(now) {
    requestAnimationFrame((t) => this._loop(t));
    const dt = (now - this._lastTime) / 1000;
    this._lastTime = now;

    this.audio.update(dt, now);

    // Mini 5-bar header audio meter
    const samples = [this.audio.subBass, this.audio.bass, this.audio.mids, this.audio.highs, this.audio.energy];
    for (let i = 0; i < this.eqBars.length; i++) {
      this.eqBars[i].style.height = `${Math.max(3, Math.round(samples[i] * 16))}px`;
    }

    // Optional smooth mouse interactor
    let interactors = [];
    if (this.pointer.active) {
      const prevX = this.pointer.x;
      const prevY = this.pointer.y;
      this.pointer.x += (this.pointer.targetX - this.pointer.x) * 0.28;
      this.pointer.y += (this.pointer.targetY - this.pointer.y) * 0.28;
      this.pointer.vx = this.pointer.vx * 0.72 + (this.pointer.x - prevX) * 60 * 0.28;
      this.pointer.vy = this.pointer.vy * 0.72 + (this.pointer.y - prevY) * 60 * 0.28;
      if (Math.hypot(this.pointer.vx, this.pointer.vy) >= Math.hypot(this.pointer.peakVx, this.pointer.peakVy) * 0.85) {
        this.pointer.peakVx = this.pointer.vx;
        this.pointer.peakVy = this.pointer.vy;
      } else {
        this.pointer.peakVx *= 0.9;
        this.pointer.peakVy *= 0.9;
      }
      interactors = [{
        id: 'mouse-0',
        x: this.pointer.x,
        y: this.pointer.y,
        vx: this.pointer.vx,
        vy: this.pointer.vy,
        peakVx: this.pointer.peakVx,
        peakVy: this.pointer.peakVy,
        gesture: this.pointer.down ? 'fist' : 'open'
      }];
    }

    // Update lyrics + visualizer
    this.lyrics.update(dt, this.bpmShakeEnabled ? this.audio : { beat: 0, drop: 0, bass: 0, mids: this.audio.mids }, this.viz._palette?.primary, now);
    const wordSnap = this.lyrics.getWordSnapshot(now);
    this.viz.update(dt, this.audio, interactors, wordSnap);

    // BPM shake on UI & lyrics
    if (this.bpmShakeEnabled) {
      const root = document.documentElement.style;
      const sx = this.audio.bpmShakeX || 0;
      const sy = this.audio.bpmShakeY || 0;
      const sr = this.audio.bpmShakeRot || 0;
      root.setProperty('--bpm-x', `${sx.toFixed(1)}px`);
      root.setProperty('--bpm-y', `${sy.toFixed(1)}px`);
      root.setProperty('--bpm-rot', `${sr.toFixed(2)}deg`);
      root.setProperty('--bpm-ui-x', `${(sx * 0.55).toFixed(1)}px`);
      root.setProperty('--bpm-ui-y', `${(sy * 0.55).toFixed(1)}px`);
    }

    const fpsEl = document.getElementById('hudFps');
    if (fpsEl) {
      const bpmTag = this.audio.mode !== 'idle' ? ` · ${this.audio.bpm} BPM` : '';
      fpsEl.textContent = `${this.viz.fps} FPS${bpmTag}`;
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new AudioVisualizerApp();
});
