# Audio Visualizer

A lightweight, high-FPS (60–98 FPS) browser-based real-time **PC & Mobile Music Visualizer** with **35 audio-reactive visual modes**, **automatic real-time synced lyrics**, **word-by-word kinetic typography**, **BPM-synced shake**, and **beat-drop supernova color shifts**.

## Features
- **35 Audio-Reactive Visual Modes:** Includes *Sonic Reactor*, *Neon Spectrum*, *Liquid Waves*, *Hyperspace*, *Beat Galaxy*, *Audio Matrix*, *Kaleidoscope*, *Sonic DNA*, *Tesla Arcs*, *Event Horizon*, *Beat Fireworks*, *Sonar Sweep*, *Synthwave Grid*, *Floral Bloom*, *Sakura Drift*, *Rose Mandala*, *Vine Garden*, *Word Impact*, and more.
- **PC System Audio Capture:** Captures any music playing on Windows (Spotify, YouTube, VLC, games, browser tabs) via Chrome/Edge `getDisplayMedia` with zero video capture overhead.
- **Real-Time Synced Lyrics (Windows):** Automatically detects the currently playing track & live playback timestamp via Windows SMTC (`mediaWatcher.ps1`), fetches synced `.lrc` lyrics via LRCLIB, and renders multiple lyric modes (*Box*, *Word Impact*, *Active Line*, *Plain Line*, *Floral Center*, *Off*) with word-by-word highlighting and `−0.5s / +0.5s` sync controls.
- **Dynamic Audio Reactivity:** Live 64-band FFT spectrum, BPM tempo speed scaling, BPM-synced UI/canvas shake, `100 ms` beat detection, and heavy beat-drop supernova explosions with automatic color shifts.
- **Mobile Ready:** Works on phones over local Wi-Fi (HTTP + optional local HTTPS for phone mic), includes a built-in local audio file player (`Play Song`), PC-to-phone SSE audio sync, and touch swipe/tap gestures.

## Quick Start

Requires **Node.js 18+** (zero external npm packages needed):

```bash
node server.js
```

Then open **http://localhost:3002** in Chrome or Edge and click **Capture PC Audio**.

### Shortcuts
- `←` / `→` — Previous / Next visual mode
- `Space` — Shuffle random mode
- `L` — Cycle lyrics style
- `Click` — Cycle color palette with wave animation
- `F` — Fullscreen
- `H` — Hide / show HUD bars
