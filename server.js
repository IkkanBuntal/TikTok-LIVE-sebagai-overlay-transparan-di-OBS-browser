import http from 'node:http';
import { readFileSync } from 'node:fs';
import { WebSocketServer } from 'ws';
import { TikTokLiveConnection, WebcastEvent } from 'tiktok-live-connector';

const username = process.argv[2];
if (!username) {
  console.error('pakai: node server.js <username_tiktok>  (atau: node server.js test)');
  process.exit(1);
}

// overlay.html dibaca tiap request, jadi edit CSS cukup refresh halaman
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(readFileSync(new URL('./overlay.html', import.meta.url)));
});

const wss = new WebSocketServer({ server, path: '/ws' });
function broadcast(obj) {
  const msg = JSON.stringify(obj);
  for (const c of wss.clients) if (c.readyState === 1) c.send(msg);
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

if (username === 'test') {
  // mode tes: kirim chat palsu tiap 2 detik, tanpa perlu LIVE
  let n = 1;
  setInterval(() => broadcast({ user: 'Penonton' + n, text: 'Halo, ini chat tes nomor ' + n++ }), 2000);
} else {
  const conn = new TikTokLiveConnection(username, {});
  conn.on(WebcastEvent.CHAT, (d) => {
    broadcast({
      user: d.user?.nickname ?? d.nickname ?? d.uniqueId ?? '?',
      text: d.comment ?? d.content ?? d.text ?? '',
      badges: mapTikTokBadges(d.user),
    });
  });
  conn.connect()
    .then((s) => console.log('Terhubung ke room', s.roomId))
    .catch((e) => console.error('Gagal konek:', e));
}

server.listen(3000, '127.0.0.1', () => console.log('Overlay: http://localhost:3000'));