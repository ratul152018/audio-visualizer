/**
 * LyricsEngine — Automatic Real-Time Synced Lyrics Controller
 * Polls Windows now-playing track & live timestamp via /api/now-playing,
 * fetches synced .lrc lines via /api/lyrics, interpolates smoothly at 60 FPS,
 * and drives the glowing beat-reactive lyric overlay.
 */

export class LyricsEngine {
  constructor() {
    this.enabled = true;
    this.offsetSec = 0; // Manual sync nudge (-/+ seconds)

    this.trackKey = '';
    this.trackTitle = '';
    this.trackArtist = '';
    this.status = 'Paused';
    this.positionSec = 0;
    this.durationSec = 0;

    this.lines = [];
    this.plainLines = [];
    this.synced = false;
    this.found = false;
    this.loading = false;
    this.manualOverride = false;

    this.activeIdx = -2;
    this.activeWordIdx = -1;
    this.floralCenterMode = false;
    this.wordHighlightEnabled = true;
    this.wordTimings = [];   // [{ word, start, end }]
    this.currentWords = [];
    this.nextLineText = '';
    this.lastWordHitMs = 0;
    this._pollTimer = null;
    this.onLineChange = null; // Callback fired whenever a new lyric line begins
    this.onWordChange = null; // Callback fired whenever a new word hits!

    // DOM Elements
    this.overlayEl = document.getElementById('lyricsOverlay');
    this.trackEl = document.getElementById('lyricsTrack');
    this.prevEl = document.getElementById('lyricPrev');
    this.currEl = document.getElementById('lyricCurr');
    this.nextEl = document.getElementById('lyricNext');
    this.progressFillEl = document.getElementById('lyricsProgressFill');
    this.timeEl = document.getElementById('lyricsTime');
  }

  _fmtTime(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${r < 10 ? '0' : ''}${r}`;
  }

  start() {
    this._pollNowPlaying();
    this._pollTimer = setInterval(() => this._pollNowPlaying(), 1100);
  }

  setEnabled(on) {
    this.enabled = on;
    this.overlayEl?.classList.toggle('hidden', !on);
  }

  setFloralCenter(on) {
    this.floralCenterMode = Boolean(on);
    this.overlayEl?.classList.toggle('floral-center', this.floralCenterMode);
    this._refreshCurrentLineDOM();
  }

  setWordHighlight(on) {
    this.wordHighlightEnabled = Boolean(on);
    this._refreshCurrentLineDOM();
  }

  _refreshCurrentLineDOM() {
    if (!this.currEl || this.currentWords.length === 0) return;
    if (this.wordHighlightEnabled && this.activeWordIdx >= 0) {
      this._renderWordHighlightedCurr(this._lastAccentColor);
    } else {
      this.currEl.textContent = this.currentWords.join(' ');
    }
  }

  nudgeOffset(deltaSec) {
    this.offsetSec = Math.round((this.offsetSec + deltaSec) * 10) / 10;
    this.activeIdx = -2; // Force immediate re-render
    return this.offsetSec;
  }

  resetOffset() {
    this.offsetSec = 0;
    this.activeIdx = -2;
    return 0;
  }

  async manualSearch(query) {
    if (!query || !query.trim()) return;
    this.manualOverride = true;
    this.loading = true;
    this._setDisplay('', 'Searching lyrics...', '');
    try {
      const url = `/api/lyrics?q=${encodeURIComponent(query.trim())}&duration=${Math.round(this.durationSec || 0)}`;
      const res = await fetch(url);
      const data = await res.json();
      this._applyLyricsResult(data, query.trim(), '');
    } catch (_) {
      this._setDisplay('', 'Could not load lyrics', '');
    } finally {
      this.loading = false;
    }
  }

  async _pollNowPlaying() {
    try {
      const res = await fetch('/api/now-playing');
      if (!res.ok) return;
      const np = await res.json();

      if (!np || !np.active || !np.title) {
        if (this.trackKey) {
          this.status = 'Paused';
        }
        return;
      }

      const key = `${np.title}::${np.artist}`;
      this.status = np.status || 'Unknown';
      this.durationSec = np.durationSec || 0;

      // Sync playback position smoothly (snap immediately on seek/track change or >0.55s drift)
      if (key !== this.trackKey) {
        this.trackKey = key;
        this.trackTitle = np.title;
        this.trackArtist = np.artist;
        this.positionSec = np.positionSec || 0;
        this.manualOverride = false;
        this.activeIdx = -2;
        this._fetchLyricsForCurrent();
      } else {
        const drift = Math.abs((np.positionSec || 0) - this.positionSec);
        if (this.status !== 'Playing' || drift > 0.55) {
          this.positionSec = np.positionSec || 0;
        } else {
          // Gentle phase pull to eliminate drift without jitter
          this.positionSec += ((np.positionSec || 0) - this.positionSec) * 0.25;
        }
      }
    } catch (_) {
      // Ignore transient poll errors
    }
  }

  async _fetchLyricsForCurrent() {
    this.loading = true;
    this.lines = [];
    this.plainLines = [];
    this.found = false;
    this.synced = false;

    const label = [this.trackTitle, this.trackArtist].filter(Boolean).join(' — ');
    if (this.trackEl) this.trackEl.textContent = label ? `♪ ${label}` : '';
    this._setDisplay('', 'Finding synced lyrics...', '');

    try {
      const url = `/api/lyrics?title=${encodeURIComponent(this.trackTitle)}&artist=${encodeURIComponent(this.trackArtist)}&duration=${Math.round(this.durationSec || 0)}`;
      const res = await fetch(url);
      const data = await res.json();
      if (!this.manualOverride) {
        this._applyLyricsResult(data, this.trackTitle, this.trackArtist);
      }
    } catch (_) {
      this._setDisplay('', '', '');
    } finally {
      this.loading = false;
    }
  }

  _applyLyricsResult(data, fallbackTitle, fallbackArtist) {
    this.found = Boolean(data && data.found);
    this.synced = Boolean(data && data.synced && data.lines && data.lines.length > 0);
    this.lines = this.synced ? data.lines : [];
    this.plainLines = (data && data.plainLines) || [];
    this.activeIdx = -2;

    const title = (data && data.trackName) || fallbackTitle;
    const artist = (data && data.artistName) || fallbackArtist;
    if (this.trackEl) {
      this.trackEl.textContent = [title, artist].filter(Boolean).length
        ? `♪ ${[title, artist].filter(Boolean).join(' — ')}`
        : '';
    }

    if (!this.found) {
      this._setDisplay('', '♪ Instrumental / No synced lyrics found', '');
    } else if (!this.synced && this.plainLines.length > 0) {
      this._setDisplay('', this.plainLines[0], this.plainLines[1] || '');
    }
  }

  _setDisplay(prev, curr, next) {
    if (this.prevEl) this.prevEl.textContent = prev || '';
    if (this.currEl) this.currEl.textContent = curr || '';
    if (this.nextEl) this.nextEl.textContent = next || '';
  }

  _buildWordTimings(lineText, lineStart, nextLineStart) {
    const words = (lineText || '').trim().split(/\s+/).filter(Boolean);
    this.currentWords = words;
    this.activeWordIdx = -1;
    if (words.length === 0) {
      this.wordTimings = [];
      return;
    }

    // Use ~84% of gap to next line (capped nicely for long instrumental breaks)
    const rawGap = nextLineStart > lineStart ? (nextLineStart - lineStart) : Math.max(2.2, words.length * 0.42);
    const span = Math.max(0.7, Math.min(rawGap * 0.84, words.length * 0.62 + 0.8));

    // Weight each word's time by character length + rough vowel/syllable weight
    const weights = words.map((w) => {
      const clean = w.replace(/[^a-zA-Z0-9]/g, '');
      const vowels = (clean.match(/[aeiouyAEIOUY]+/g) || []).length;
      return Math.max(1.2, clean.length * 0.45 + vowels * 0.9);
    });
    const totalW = weights.reduce((a, b) => a + b, 0) || 1;

    let cursor = lineStart;
    this.wordTimings = words.map((word, idx) => {
      const dur = (weights[idx] / totalW) * span;
      const entry = { word, start: cursor, end: cursor + dur };
      cursor += dur;
      return entry;
    });
  }

  getWordSnapshot(nowMs) {
    const idx = Math.max(0, Math.min(this.currentWords.length - 1, this.activeWordIdx));
    const entry = this.wordTimings[idx] || null;
    return {
      hasLyrics: this.currentWords.length > 0 && this.activeIdx >= 0,
      words: this.currentWords,
      activeWordIdx: this.activeWordIdx,
      activeWord: entry ? entry.word : '',
      nextLine: this.nextLineText || '',
      trackLabel: this.trackEl ? this.trackEl.textContent : '',
      msSinceHit: nowMs - this.lastWordHitMs
    };
  }

  /**
   * Called at 60 FPS inside the main animation loop.
   */
  update(dt, audio, accentColor, nowMs = performance.now()) {
    if (this.status === 'Playing') {
      this.positionSec += dt;
    }

    this._lastAccentColor = accentColor;

    // Always advance playback & word sync (so Word Impact works even when DOM card is hidden!)
    if (this.enabled && this.overlayEl) {
      if (this.progressFillEl && this.durationSec > 1) {
        const pct = Math.max(0, Math.min(100, (this.positionSec / this.durationSec) * 100));
        this.progressFillEl.style.width = `${pct.toFixed(1)}%`;
        if (accentColor) this.progressFillEl.style.background = accentColor;
      }
      if (this.timeEl && this.durationSec > 1) {
        this.timeEl.textContent = `${this._fmtTime(this.positionSec)} / ${this._fmtTime(this.durationSec)}`;
      }

      if (this.currEl) {
        const scale = 1 + (audio ? audio.beat * 0.07 + audio.drop * 0.10 : 0);
        const bx = audio ? (audio.bpmShakeX || 0) * 0.85 : 0;
        const by = audio ? (audio.bpmShakeY || 0) * 0.85 : 0;
        const brot = audio ? (audio.bpmShakeRot || 0) * 0.7 : 0;
        this.currEl.style.transform = `translate3d(${bx.toFixed(1)}px, ${by.toFixed(1)}px, 0) rotate(${brot.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
        if (this.floralCenterMode) {
          this.currEl.style.textShadow = '0 0 14px rgba(255, 255, 255, 0.85)';
        } else if (accentColor) {
          this.currEl.style.textShadow = `0 2px 14px #000, 0 0 ${18 + (audio ? Math.round(audio.bass * 26) : 0)}px ${accentColor}`;
        }
      }
    }

    if (this.loading || !this.found) return;

    const t = this.positionSec + this.offsetSec;

    if (this.synced && this.lines.length > 0) {
      // Binary/linear search for active timestamped line
      let idx = -1;
      for (let i = 0; i < this.lines.length; i++) {
        if (this.lines[i].time <= t) idx = i;
        else break;
      }

      if (idx !== this.activeIdx) {
        this.activeIdx = idx;
        const prevText = idx > 0 ? this.lines[idx - 1].text : '';
        const currText = idx >= 0 ? this.lines[idx].text : '♪  ·  ·  ·';
        const nextText = idx + 1 < this.lines.length ? this.lines[idx + 1].text : '';
        this.nextLineText = nextText;
        this._setDisplay(prevText, currText, nextText);

        if (idx >= 0 && currText) {
          const nextStart = idx + 1 < this.lines.length ? this.lines[idx + 1].time : (this.lines[idx].time + 3.5);
          this._buildWordTimings(currText, this.lines[idx].time, nextStart);
        } else {
          this.currentWords = [];
          this.wordTimings = [];
          this.activeWordIdx = -1;
        }

        // Trigger crisp fade-in animation class on line change
        if (this.currEl) {
          this.currEl.classList.remove('lyric-pop');
          void this.currEl.offsetWidth;
          this.currEl.classList.add('lyric-pop');
        }

        // Notify visualizer to fire particle burst / wave on every sung line change!
        if (idx >= 0 && currText && typeof this.onLineChange === 'function') {
          this.onLineChange(currText, idx);
        }
      }

      // Word-by-word progression with subtle vocal-band snap
      if (this.wordTimings.length > 0) {
        const vocalSnap = audio && audio.mids > 0.45 ? 0.06 : 0;
        const wt = t + vocalSnap;
        let wIdx = 0;
        for (let i = 0; i < this.wordTimings.length; i++) {
          if (this.wordTimings[i].start <= wt) wIdx = i;
          else break;
        }

        if (wIdx !== this.activeWordIdx) {
          this.activeWordIdx = wIdx;
          this.lastWordHitMs = nowMs;
          if (this.wordHighlightEnabled) {
            this._renderWordHighlightedCurr(accentColor);
          }
          if (typeof this.onWordChange === 'function') {
            this.onWordChange(this.currentWords[wIdx], wIdx, this.currentWords.length);
          }
        }
      }
    } else if (this.plainLines.length > 0 && this.durationSec > 10) {
      // Approximate scroll through plain lyrics if synced timestamps unavailable
      const frac = Math.max(0, Math.min(0.99, t / this.durationSec));
      const idx = Math.floor(frac * this.plainLines.length);
      if (idx !== this.activeIdx) {
        this.activeIdx = idx;
        this._setDisplay(
          idx > 0 ? this.plainLines[idx - 1] : '',
          this.plainLines[idx] || '',
          this.plainLines[idx + 1] || ''
        );
      }
    }
  }

  _renderWordHighlightedCurr(accentColor) {
    if (!this.currEl || this.currentWords.length === 0) return;
    this.currEl.innerHTML = '';

    // Rich dark high-contrast active highlight color when sitting on Floral Bloom's bright white core
    const floralInkMap = {
      '#22d3ee': '#0369a1', // Deep Ocean Blue
      '#ec4899': '#be185d', // Deep Rose Magenta
      '#f97316': '#c2410c', // Deep Burnt Amber
      '#10b981': '#047857', // Deep Emerald
      '#ffffff': '#000000'  // Pure Jet Black
    };
    const activeColor = this.floralCenterMode
      ? (floralInkMap[accentColor] || '#000000')
      : accentColor;

    for (let i = 0; i < this.currentWords.length; i++) {
      const span = document.createElement('span');
      span.textContent = this.currentWords[i];
      if (i === this.activeWordIdx) {
        span.className = 'w-word w-active';
        if (activeColor) span.style.color = activeColor;
      } else if (i < this.activeWordIdx) {
        span.className = 'w-word w-past';
      } else {
        span.className = 'w-word w-future';
      }
      this.currEl.appendChild(span);
      if (i < this.currentWords.length - 1) {
        this.currEl.appendChild(document.createTextNode(' '));
      }
    }
  }
}
