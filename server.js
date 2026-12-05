import http from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { TikTokLiveConnection, WebcastEvent } from 'tiktok-live-connector';

function readPort(name, fallback) {
  const port = Number(process.env[name] || fallback);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`${name} harus berupa nomor port antara 1 dan 65535.`);
  }
  return port;
}

const overlayPort = readPort('OVERLAY_PORT', 3000);
const controlPort = readPort('CONTROL_PORT', 3001);
if (overlayPort === controlPort) throw new Error('Port overlay dan panel kontrol harus berbeda.');
const username = process.argv[2];
const customCssPath = fileURLToPath(new URL('./custom.css', import.meta.url));

function loadCustomCss() {
  try {
    return readFileSync(customCssPath, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return '';
    throw error;
  }
}

let customCss = loadCustomCss();

const overlayServer = http.createServer((req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(readFileSync(new URL('./overlay.html', import.meta.url)));
});

const wss = new WebSocketServer({ server: overlayServer, path: '/ws' });
wss.on('error', (error) => {
  console.error(`Overlay gagal dijalankan pada port ${overlayPort}: ${error.message}`);
  process.exit(1);
});
wss.on('connection', (client) => {
  client.send(JSON.stringify({ type: 'custom-css', css: customCss }));
});
let controlServer;
let activeConnection;
let tunnelProcess;
let testInterval;

const session = {
  running: false,
  username: '',
  liveStatus: 'stopped',
  tunnelStatus: 'stopped',
  tunnelUrl: '',
  error: '',
};

function broadcast(message) {
  const data = JSON.stringify(message);
  for (const client of wss.clients) {
    if (client.readyState === 1) client.send(data);
  }
}

function mapTikTokBadges(user) {
  return (user?.badgeList ?? [])
    .flatMap((badge) => {
      if (!badge || badge.display === false) return [];
      const imageUrls = [
        ...(badge.image?.image?.urlList ?? []),
        ...(badge.combine?.icon?.urlList ?? []),
        ...(badge.combine?.background?.leftSideImage?.urlList ?? []),
      ];
      const image = imageUrls.find((url) => typeof url === 'string' && url.startsWith('https://')) ?? '';
      const label = badge.str?.str
        || badge.combine?.str
        || badge.text?.pieces?.filter(Boolean).join(' ')
        || badge.text?.defaultPattern
        || '';
      return image || label ? [{ image, label }] : [];
    })
    .slice(0, 5);
}

function connectToTikTok(liveUsername, onConnected, onError) {
  const connection = new TikTokLiveConnection(liveUsername, {});
  connection.on(WebcastEvent.CHAT, (message) => {
    broadcast({
      user: message.user?.nickname ?? message.nickname ?? message.uniqueId ?? '?',
      text: message.comment ?? message.content ?? message.text ?? '',
      badges: mapTikTokBadges(message.user),
    });
  });
  connection.connect().then(onConnected).catch(onError);
  return connection;
}

function getCloudflaredPath() {
  const configuredPath = process.env.CLOUDFLARED_PATH;
  const programFilesX86 = process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)';
  const installedPath = join(programFilesX86, 'cloudflared', 'cloudflared.exe');
  const bundledPath = fileURLToPath(new URL('./cloudflared.exe', import.meta.url));
  if (configuredPath && existsSync(configuredPath)) return configuredPath;
  if (existsSync(bundledPath)) return bundledPath;
  if (existsSync(installedPath)) return installedPath;
  return 'cloudflared';
}

function startTunnel() {
  session.tunnelStatus = 'starting';
  const process = spawn(
    getCloudflaredPath(),
    ['tunnel', '--no-autoupdate', '--url', `http://127.0.0.1:${overlayPort}`],
    { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] },
  );
  tunnelProcess = process;

  let output = '';
  const readOutput = (chunk) => {
    output = (output + chunk.toString()).slice(-8000);
    const url = output.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i)?.[0];
    if (url) {
      session.tunnelUrl = url;
      session.tunnelStatus = 'ready';
    }
  };
  process.stdout.on('data', readOutput);
  process.stderr.on('data', readOutput);
  process.on('error', (error) => {
    if (tunnelProcess !== process) return;
    session.tunnelStatus = 'error';
    session.error = `Cloudflare Tunnel gagal dijalankan: ${error.message}`;
  });
  process.on('exit', (code) => {
    if (tunnelProcess !== process) return;
    tunnelProcess = undefined;
    session.tunnelUrl = '';
    session.tunnelStatus = 'error';
    session.error = `Cloudflare Tunnel berhenti (kode ${code ?? 'tidak diketahui'}).`;
  });
}

function getSessionStatus() {
  return { ...session };
}

function startSession(liveUsername) {
  session.running = true;
  session.username = liveUsername;
  session.liveStatus = liveUsername === 'test' ? 'mode tes' : 'menghubungkan';
  session.tunnelStatus = 'starting';
  session.tunnelUrl = '';
  session.error = '';

  if (liveUsername === 'test') {
    let number = 1;
    testInterval = setInterval(() => {
      broadcast({ user: `Penonton${number}`, text: `Halo, ini chat tes nomor ${number++}` });
    }, 2000);
  } else {
    const connection = connectToTikTok(
      liveUsername,
      (room) => {
        if (activeConnection === connection) session.liveStatus = `terhubung ke room ${room.roomId}`;
      },
      (error) => {
        if (activeConnection === connection) {
          session.liveStatus = 'gagal terhubung';
          session.error = `Koneksi TikTok gagal: ${error.message ?? error}`;
        }
      },
    );
    activeConnection = connection;
  }

  startTunnel();
}

async function stopSession() {
  if (testInterval) {
    clearInterval(testInterval);
    testInterval = undefined;
  }

  const connection = activeConnection;
  activeConnection = undefined;
  const tunnel = tunnelProcess;
  tunnelProcess = undefined;
  if (tunnel && tunnel.exitCode === null) tunnel.kill();

  let error = '';
  if (connection) {
    try {
      await connection.disconnect();
    } catch (disconnectError) {
      error = `Koneksi TikTok gagal dihentikan: ${disconnectError.message ?? disconnectError}`;
    }
  }

  session.running = false;
  session.username = '';
  session.liveStatus = 'stopped';
  session.tunnelStatus = 'stopped';
  session.tunnelUrl = '';
  session.error = error;
}

function sendJson(res, status, body) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(body));
}

async function readJsonBody(req, maxBytes = 4096) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) throw new RangeError('Permintaan terlalu besar.');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

async function handleControlRequest(req, res) {
  const allowedHosts = new Set([`localhost:${controlPort}`, `127.0.0.1:${controlPort}`]);
  const allowedOrigins = new Set([
    `http://localhost:${controlPort}`,
    `http://127.0.0.1:${controlPort}`,
  ]);
  if (!allowedHosts.has(req.headers.host?.toLowerCase())) {
    sendJson(res, 403, { error: 'Control panel hanya dapat dibuka dari komputer ini.' });
    return;
  }
  if (req.headers.origin && !allowedOrigins.has(req.headers.origin)) {
    sendJson(res, 403, { error: 'Origin permintaan tidak diizinkan.' });
    return;
  }

  const path = req.url?.split('?')[0];
  if (req.method === 'GET' && (path === '/' || path === '/control')) {
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    res.end(readFileSync(new URL('./control.html', import.meta.url)));
    return;
  }
  if (req.method === 'GET' && path === '/api/status') {
    sendJson(res, 200, getSessionStatus());
    return;
  }
  if (req.method === 'GET' && path === '/api/css') {
    sendJson(res, 200, { css: customCss });
    return;
  }
  if (req.method === 'POST' && path === '/api/css') {
    let body;
    try {
      body = await readJsonBody(req, 200 * 1024);
    } catch (error) {
      const status = error instanceof RangeError ? 413 : 400;
      sendJson(res, status, { error: `Data CSS tidak valid: ${error.message}` });
      return;
    }
    if (typeof body?.css !== 'string') {
      sendJson(res, 400, { error: 'Isi CSS harus berupa teks.' });
      return;
    }
    if (Buffer.byteLength(body.css, 'utf8') > 32 * 1024) {
      sendJson(res, 413, { error: 'CSS terlalu besar. Batas ukuran adalah 32 KB.' });
      return;
    }
    try {
      await writeFile(customCssPath, body.css, 'utf8');
    } catch (error) {
      sendJson(res, 500, { error: `CSS tidak dapat disimpan: ${error.message}` });
      return;
    }
    customCss = body.css;
    broadcast({ type: 'custom-css', css: customCss });
    sendJson(res, 200, { css: customCss });
    return;
  }
  if (req.method === 'POST' && path === '/api/start') {
    let body;
    try {
      body = await readJsonBody(req);
    } catch (error) {
      sendJson(res, 400, { error: `Data tidak valid: ${error.message}` });
      return;
    }
    const liveUsername = typeof body?.username === 'string'
      ? body.username.trim().replace(/^@/, '')
      : '';
    if (liveUsername !== 'test' && !/^[a-zA-Z0-9._]{1,24}$/.test(liveUsername)) {
      sendJson(res, 400, { error: 'Masukkan username TikTok yang valid, atau "test" untuk mencoba.' });
      return;
    }
    if (session.running) {
      sendJson(res, 409, { error: 'Sesi sedang berjalan. Hentikan dulu sebelum memulai lagi.' });
      return;
    }
    try {
      startSession(liveUsername);
    } catch (error) {
      await stopSession();
      session.liveStatus = 'error';
      session.tunnelStatus = 'error';
      session.error = error.message ?? String(error);
      sendJson(res, 500, { error: session.error });
      return;
    }
    sendJson(res, 202, getSessionStatus());
    return;
  }
  if (req.method === 'POST' && path === '/api/stop') {
    await stopSession();
    sendJson(res, 200, getSessionStatus());
    return;
  }
  sendJson(res, 404, { error: 'Halaman atau endpoint tidak ditemukan.' });
}

function startLegacyMode(liveUsername) {
  if (liveUsername === 'test') {
    let number = 1;
    testInterval = setInterval(() => {
      broadcast({ user: `Penonton${number}`, text: `Halo, ini chat tes nomor ${number++}` });
    }, 2000);
    return;
  }
  activeConnection = connectToTikTok(
    liveUsername,
    (room) => console.log('Terhubung ke room', room.roomId),
    (error) => console.error('Gagal konek:', error),
  );
}

overlayServer.listen(overlayPort, '127.0.0.1', () => {
  console.log(`Overlay lokal: http://127.0.0.1:${overlayPort}`);
});

if (username) {
  startLegacyMode(username);
} else {
  controlServer = http.createServer((req, res) => {
    void handleControlRequest(req, res);
  });
  controlServer.on('error', (error) => {
    console.error(`Panel kontrol gagal dijalankan pada port ${controlPort}: ${error.message}`);
    process.exit(1);
  });
  controlServer.listen(controlPort, '127.0.0.1', () => {
    console.log(`Panel kontrol: http://127.0.0.1:${controlPort}`);
  });
}

process.on('SIGINT', () => {
  void stopSession().finally(() => {
    for (const client of wss.clients) client.close();
    wss.close();
    overlayServer.close();
    controlServer?.close();
  });
});
process.on('exit', () => {
  if (tunnelProcess && tunnelProcess.exitCode === null) tunnelProcess.kill();
});
