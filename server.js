const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn } = require('child_process');

const PORT = process.env.PORT || 3002;
const HTTPS_PORT = process.env.HTTPS_PORT || 3443;
const HOST = '0.0.0.0'; // Accessible from phones on the same Wi-Fi!
const startedAt = Date.now();
const PUBLIC_DIR = path.join(__dirname, 'public');
const NODE_MODULES_DIR = path.join(__dirname, 'node_modules');

// Real-time PC -> Phone audio telemetry broadcast (SSE)
const sseClients = new Set();
let lastAudioBroadcastMs = 0;

function getLanIPs() {
  const ips = [];
  const nets = os.networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.task': 'application/octet-stream'
};

// ============================================================
// Persistent Windows Media Session Watcher (Zero-lag SMTC)
// ============================================================
let latestMedia = { active: false };
const lyricsCache = new Map();

function startMediaWatcher() {
  if (process.platform !== 'win32') return;
  const scriptPath = path.join(__dirname, 'mediaWatcher.ps1');
  if (!fs.existsSync(scriptPath)) return;

  const ps = spawn(
    'powershell.exe',
    ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', scriptPath],
    { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }
  );

  let buf = '';
  ps.stdout.on('data', (chunk) => {
    buf += chunk.toString('utf8');
    let nl;
    while ((nl = buf.indexOf('\n')) !== -1) {
      const line = buf.slice(0, nl).trim();
      buf = buf.slice(nl + 1);
      if (!line.startsWith('{')) continue;
      try {
        latestMedia = JSON.parse(line);
      } catch (_) {}
    }
  });

  ps.on('exit', () => {
    setTimeout(startMediaWatcher, 4000);
  });
}

startMediaWatcher();

function getLiveMediaSnapshot() {
  if (!latestMedia || !latestMedia.active) {
    return { active: false };
  }

  let livePositionSec = Number(latestMedia.positionSec) || 0;
  const dur = Number(latestMedia.durationSec) || 0;
  const nowMs = Date.now();

  if (latestMedia.status === 'Playing' && latestMedia.lastUpdatedMs > 0) {
    const elapsed = (nowMs - latestMedia.lastUpdatedMs) / 1000;
    // Guard against bogus clock offsets
    if (elapsed > 0 && elapsed < 3600) {
      livePositionSec += elapsed;
    }
  }
  if (dur > 0 && livePositionSec > dur) {
    livePositionSec = dur;
  }

  return {
    active: true,
    title: latestMedia.title || '',
    artist: latestMedia.artist || '',
    status: latestMedia.status || 'Unknown',
    positionSec: Math.round(livePositionSec * 1000) / 1000,
    durationSec: dur,
    source: latestMedia.source || ''
  };
}

// ============================================================
// LRCLIB Synced Lyrics Fetcher + Smart Title Cleaner
// ============================================================
function cleanTrackString(str) {
  return (str || '')
    .replace(/\s*[\(\[](?:official\s*(?:music\s*)?video|official\s*audio|lyrics?|audio|visualizer|hd|4k|hq|mv|explicit|clean|remastered.*?)[\)\]]/gi, '')
    .replace(/\s*[-–|]\s*topic$/i, '')
    .replace(/\s+(?:ft\.?|feat\.?)\s+.+$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseLrc(lrcText) {
  if (!lrcText) return [];
  const lines = [];
  const rawLines = lrcText.split(/\r?\n/);
  const timeRegex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;

  for (const raw of rawLines) {
    const times = [];
    let match;
    timeRegex.lastIndex = 0;
    while ((match = timeRegex.exec(raw)) !== null) {
      const min = parseInt(match[1], 10);
      const sec = parseInt(match[2], 10);
      const fracStr = match[3] || '0';
      const frac = parseInt(fracStr.padEnd(3, '0').slice(0, 3), 10) / 1000;
      times.push(min * 60 + sec + frac);
    }
    const text = raw.replace(timeRegex, '').trim();
    if (times.length > 0 && text.length > 0) {
      for (const t of times) {
        lines.push({ time: t, text });
      }
    }
  }

  lines.sort((a, b) => a.time - b.time);
  return lines;
}

async function fetchSyncedLyrics(rawTitle, rawArtist, durationSec, manualQuery) {
  const cleanTitle = cleanTrackString(rawTitle);
  const cleanArtist = cleanTrackString(rawArtist);
  const cacheKey = manualQuery
    ? `q:${manualQuery.toLowerCase()}`
    : `${cleanTitle.toLowerCase()}::${cleanArtist.toLowerCase()}`;

  if (lyricsCache.has(cacheKey)) {
    return lyricsCache.get(cacheKey);
  }

  let best = null;
  const headers = { 'User-Agent': 'AudioVisualizer/1.0 (local-desktop)' };

  try {
    // 1. Direct exact match when title + artist are present
    if (!manualQuery && cleanTitle && cleanArtist) {
      const url = new URL('https://lrclib.net/api/get');
      url.searchParams.set('track_name', cleanTitle);
      url.searchParams.set('artist_name', cleanArtist);
      if (durationSec > 10) url.searchParams.set('duration', String(Math.round(durationSec)));
      const res = await fetch(url, { headers });
      if (res.ok) {
        const data = await res.json();
        if (data && (data.syncedLyrics || data.plainLyrics)) {
          best = data;
        }
      }
    }

    // 2. Fallback fuzzy search on LRCLIB
    if (!best) {
      const q = manualQuery || [cleanArtist, cleanTitle].filter(Boolean).join(' ');
      if (q) {
        const url = new URL('https://lrclib.net/api/search');
        url.searchParams.set('q', q);
        const res = await fetch(url, { headers });
        if (res.ok) {
          const list = await res.json();
          if (Array.isArray(list) && list.length > 0) {
            const withSynced = list.filter((item) => Boolean(item.syncedLyrics));
            const pool = withSynced.length > 0 ? withSynced : list.filter((item) => Boolean(item.plainLyrics));
            if (pool.length > 0) {
              if (durationSec > 10) {
                pool.sort((a, b) => Math.abs((a.duration || 0) - durationSec) - Math.abs((b.duration || 0) - durationSec));
              }
              best = pool[0];
            }
          }
        }
      }
    }
  } catch (err) {
    console.warn('[Lyrics] LRCLIB fetch error:', err.message);
  }

  const result = best
    ? {
        found: true,
        synced: Boolean(best.syncedLyrics),
        trackName: best.trackName || cleanTitle,
        artistName: best.artistName || cleanArtist,
        duration: best.duration || durationSec || 0,
        lines: best.syncedLyrics ? parseLrc(best.syncedLyrics) : [],
        plainLines: best.plainLyrics ? best.plainLyrics.split(/\r?\n/).filter((l) => l.trim()) : []
      }
    : {
        found: false,
        synced: false,
        trackName: cleanTitle || manualQuery || '',
        artistName: cleanArtist || '',
        lines: [],
        plainLines: []
      };

  // Cache for this session (limit size)
  if (lyricsCache.size > 120) lyricsCache.clear();
  lyricsCache.set(cacheKey, result);
  return result;
}

// ============================================================
// HTTP Server
// ============================================================
function sendFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*'
    });
    res.end(data);
  });
}

function redirect(res, location) {
  res.writeHead(302, {
    Location: location,
    'Access-Control-Allow-Origin': '*'
  });
  res.end();
}

const requestHandler = async (req, res) => {
  const reqUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  let pathname = decodeURIComponent(reqUrl.pathname || '/');

  if (pathname === '/api/now-playing') {
    const snap = getLiveMediaSnapshot();
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(snap));
    return;
  }

  // PC pushes live audio FFT frame -> server broadcasts to connected phones!
  if (pathname === '/api/sync-audio' && req.method === 'POST') {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 32768) req.destroy();
    });
    req.on('end', () => {
      lastAudioBroadcastMs = Date.now();
      if (sseClients.size > 0 && body) {
        const msg = `data: ${body}\n\n`;
        for (const client of sseClients) {
          try { client.write(msg); } catch (_) { sseClients.delete(client); }
        }
      }
      res.writeHead(204);
      res.end();
    });
    return;
  }

  // Phone subscribes to live PC audio telemetry via Server-Sent Events (works on plain HTTP!)
  if (pathname === '/api/audio-stream') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*'
    });
    res.write(': connected\n\n');
    sseClients.add(res);
    req.on('close', () => {
      sseClients.delete(res);
    });
    return;
  }

  if (pathname === '/api/lyrics') {
    const title = reqUrl.searchParams.get('title') || '';
    const artist = reqUrl.searchParams.get('artist') || '';
    const dur = parseFloat(reqUrl.searchParams.get('duration') || '0') || 0;
    const q = reqUrl.searchParams.get('q') || '';
    const data = await fetchSyncedLyrics(title, artist, dur, q);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(data));
    return;
  }

  if (pathname === '/api/status') {
    const ips = getLanIPs();
    const pfxPath = path.join(__dirname, '.certs', 'local.pfx');
    const hasHttps = fs.existsSync(pfxPath);
    const payload = JSON.stringify({
      ok: true,
      uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
      lanUrls: ips.map((ip) => `http://${ip}:${PORT}`),
      httpsUrl: hasHttps && ips.length > 0 ? `https://${ips[0]}:${HTTPS_PORT}` : null,
      pcAudioStreaming: (Date.now() - lastAudioBroadcastMs) < 2500
    });
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(payload);
    return;
  }

  if (pathname === '/') pathname = '/index.html';
  const safePath = path.normalize(pathname).replace(/^(\.\.[/\\])+/, '');
  const targetFile = path.join(PUBLIC_DIR, safePath);

  if (targetFile.startsWith(PUBLIC_DIR) && fs.existsSync(targetFile) && fs.statSync(targetFile).isFile()) {
    return sendFile(res, targetFile);
  }

  return sendFile(res, path.join(PUBLIC_DIR, 'index.html'));
};

const server = http.createServer(requestHandler);
server.listen(PORT, HOST, () => {
  console.log('\n  AUDIO VISUALIZER // Music + Live Lyrics (PC + Mobile)');
  console.log('  Local URL:       http://localhost:' + PORT);
  const ips = getLanIPs();
  for (const ip of ips) {
    console.log('  Phone HTTP URL:  http://' + ip + ':' + PORT);
  }
});

// Start local HTTPS server on :3443 so Phone Mic works on Android Chrome & iOS Safari!
const pfxPath = path.join(__dirname, '.certs', 'local.pfx');
if (fs.existsSync(pfxPath)) {
  try {
    const httpsServer = https.createServer(
      { pfx: fs.readFileSync(pfxPath), passphrase: 'local' },
      requestHandler
    );
    httpsServer.on('error', (err) => {
      console.warn('[HTTPS] Listener warning:', err.message);
    });
    httpsServer.listen(HTTPS_PORT, HOST, () => {
      const ips = getLanIPs();
      for (const ip of ips) {
        console.log('  Phone HTTPS URL: https://' + ip + ':' + HTTPS_PORT + '  (for Phone Mic)');
      }
      console.log('');
    });
  } catch (err) {
    console.warn('[HTTPS] Could not start HTTPS listener:', err.message);
  }
}
