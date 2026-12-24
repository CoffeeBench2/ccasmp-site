// Draws the flight recorder: paper coming off a brass roller, a pen, and the counter below. One picture is 1080 x 1920, for any moment t.
import { strip, story, short, ZERO, FULL, STEP } from './year.js?v=432ebcd235';
import { bust } from './skin.js?v=432ebcd235';
import { date, time } from './feed.js?v=432ebcd235';

const W = 1080, H = 1920, PEN = 1390, INK = '#2b1a10', COFFEE = '#6b4529', RED = '#a8402b', PAPER = '#f7edda', LINE = 'rgb(122 82 51 / .3)', BRASS = '#d79a3c', CREAM = '#f6ebdd';
const sag = x => -20 * (1 - ((x - 540) / 480) ** 2);       // the pen swings on an arm, so its lines of time are arcs
const image = src => new Promise(ok => { if (!src) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

export async function recorder(p, y, names) {
  const s = story(p, y, names), l = strip(s), photo = document.createElement('canvas'); photo.width = 200; photo.height = 268;
  const [sky, logo] = await Promise.all(['img/sky-phone.webp', 'img/logo.webp'].map(image)), pics = new Map(await Promise.all(s.cargo.map(async c => [c.pic, await image(c.pic)])));
  if (s.crew) await image('img/zeppelin.webp').then(i => { if (i) { const k = 200 / i.width; photo.getContext('2d').drawImage(i, 0, 134 - i.height * k / 2, 200, i.height * k); } }); else await bust(photo, s.skin, s.slim);
  await Promise.all([400, 500, 600, 700].map(w => document.fonts.load(`${w} 40px Outfit`))).catch(() => {});

  /** Text that gets smaller until it fits. */
  function put(g, t, x, y, size, o = {}) {
    const { weight = 500, color = INK, wide = 760, align = 'left', least = 26 } = o; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'alphabetic';
    const font = () => { g.font = `${weight} ${size}px Outfit, "Segoe UI", sans-serif`; }; font(); while (g.measureText(t).width > wide && size > least) { size -= 2; font(); } g.fillText(t, x, y); return g.measureText(t).width;
  }
  function wrap(g, t, x, y, size, wide, color) { g.font = `500 ${size}px Outfit, "Segoe UI", sans-serif`; let row = '', at = y; for (const w of t.split(' ')) { if (row && g.measureText(row + ' ' + w).width > wide) { put(g, row, x, at, size, { color, wide }); at += size * 1.3; row = w; } else row = row ? row + ' ' + w : w; } put(g, row, x, at, size, { color, wide }); }
  function card(g, x, y, w, h, turn = 0) { g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(turn); g.shadowColor = 'rgb(91 58 32 / .35)'; g.shadowBlur = 22; g.shadowOffsetY = 8; g.fillStyle = '#fffaf0'; g.fillRect(-w / 2, -h / 2, w, h); g.restore(); }
  function passport(g, x, y, w, turn) {
    const h = w * 1.33; card(g, x - 12, y - 12, w + 24, h + 24, turn); g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(turn); g.beginPath(); g.rect(-w / 2, -h / 2, w, h); g.clip();
    if (sky) { const k = h / sky.height * 1.7; g.drawImage(sky, -w / 2 - 40, -h / 2 - h * .3, sky.width * k, sky.height * k); } g.imageSmoothingEnabled = s.crew; g.drawImage(photo, -w / 2, -h / 2, w, h); g.restore();
  }
  function stamp(g, x, y, k, small, big) {
    if (k <= 0) return; const z = 1 + (1 - k) * .7; g.save(); g.globalAlpha = Math.min(1, k * 1.4) * .92; g.translate(x, y); g.rotate(-.13); g.scale(z, z); g.strokeStyle = g.fillStyle = RED;
    g.lineWidth = 7; g.beginPath(); g.roundRect(-250, -82, 500, 164, 20); g.stroke(); g.lineWidth = 2.5; g.beginPath(); g.roundRect(-237, -69, 474, 138, 12); g.stroke();
    put(g, small, 0, -24, 30, { weight: 600, color: RED, align: 'center', wide: 430 }); put(g, big, 0, 42, 66, { weight: 700, color: RED, align: 'center', wide: 430 }); g.restore();
  }

  const show = {
    head(g) {
      put(g, 'Flight recorder', 215, 250, 46, { weight: 600, color: COFFEE }); put(g, '2026', 206, 455, 230, { weight: 700, wide: 780 }); passport(g, 225, 540, 250, -.035);
      put(g, s.name, 530, 690, 84, { weight: 700, wide: 420, least: 34 }); put(g, s.first, 532, 752, 38, { color: COFFEE, wide: 420, least: 24 });
    },
    season(g, i) {
      card(g, 215, i.y, 735, 210, i.n % 2 ? .008 : -.01); g.fillStyle = PAPER; g.beginPath(); g.arc(262, i.y + 105, 17, 0, 7); g.fill(); g.strokeStyle = LINE; g.lineWidth = 3; g.stroke();
      put(g, `Season ${i.n}`, 320, i.y + 88, 44, { color: COFFEE, weight: 600 }); const h = i.s / 3600; put(g, h < 10 ? time(i.s) : Math.floor(h).toLocaleString('en') + ' hours', 318, i.y + 164, 80, { weight: 700, wide: 600 });
    },
    trace(g, i, a, b) {
      const max = i.max / 60, unit = [.25, .5, 1, 2, 5, 10, 25, 50, 100].find(u => max / u <= 4) || 200; put(g, 'Season 3, day by day', 215, i.y + 90, 62, { weight: 700 }); put(g, 'Each step down is a day. Further right means more hours.', 215, i.y + 146, 34, { color: COFFEE, wide: 740 });
      const end = i.top + (i.to - i.from) * STEP; g.lineWidth = 2; g.strokeStyle = LINE;
      for (let v = 0; v <= max * 1.001; v += unit) { const x = ZERO + (FULL - ZERO) * v / max; g.beginPath(); g.moveTo(x, i.top - 40 + sag(x)); g.lineTo(x, end + 20 + sag(x)); g.stroke(); put(g, v ? (v < 1 ? v * 60 + ' min' : v + ' h') : '0', x, i.top - 56 + sag(x), 28, { color: COFFEE, align: 'center' }); }
      for (let q = i.from; q <= i.to; q++) { const yy = i.top + (q - i.from) * STEP; if (yy < a - 60 || yy > b + 60) continue; const d = new Date(Date.parse(s.start + 'T12:00:00Z') + q * 864e5), week = q === i.from || (d.getUTCDay() === 1 && q > i.from + 2); if (!week) continue; g.beginPath(); for (let x = ZERO; x <= FULL; x += 24) g.lineTo(x, yy + sag(x)); g.stroke(); put(g, date(d.toISOString().slice(0, 10), { day: 'numeric', month: 'short' }), 118, yy + sag(ZERO) + 9, 26, { color: COFFEE, wide: 92, least: 20 }); }
    },
    note(g, i) { g.strokeStyle = COFFEE; g.lineWidth = 2; g.beginPath(); g.moveTo(i.x + 14, i.at + sag(i.x)); g.lineTo(640, i.y + 34); g.stroke(); g.fillStyle = RED; g.beginPath(); g.arc(i.x, i.at + sag(i.x), 11, 0, 7); g.fill(); put(g, i.big, 658, i.y + 52, 60, { weight: 700, wide: 300, least: 40 }); wrap(g, i.small, 660, i.y + 100, 33, 295, COFFEE); },
    none(g, i) { put(g, 'No flights in season 3 yet', 215, i.y + 90, 56, { weight: 700, wide: 730 }); put(g, "There's still room in the sky.", 215, i.y + 150, 40, { color: COFFEE }); },
    title(g, i) { put(g, 'On board', 215, i.y + 90, 76, { weight: 700 }); put(g, 'Counted in the season 3 world.', 217, i.y + 144, 34, { color: COFFEE }); },
    cargo(g, i) { const m = pics.get(i.pic); if (m) { g.imageSmoothingEnabled = false; g.drawImage(m, 205, i.y + 42, 128, 128); g.imageSmoothingEnabled = true; } put(g, i.big, 372, i.y + 98, 92, { weight: 700, wide: 550 }); put(g, i.small, 375, i.y + 150, 40, { color: COFFEE, wide: 550 }); if (i.more) put(g, i.more, 375, i.y + 198, 36, { wide: 550 }); },
    end(g, i, a, b, pos) {
      const y = i.y; put(g, 'Flight recorder 2026', 215, y + 130, 40, { weight: 600, color: COFFEE }); put(g, s.name, 212, y + 218, 92, { weight: 700, wide: 470, least: 40 }); passport(g, 730, y + 78, 190, .04);
      const h = s.total / 3600; put(g, Math.floor(h).toLocaleString('en'), 205, y + 470, 230, { weight: 700, wide: 480 }); put(g, Math.floor(h) === 1 ? 'hour in the air' : 'hours in the air', 217, y + 530, 48, { color: COFFEE }); if (s.rank) put(g, s.rank, 217, y + 592, 42, { weight: 600, wide: 730 });
      const bars = s.seasons.length > 1 ? s.seasons : [], max = Math.max(1, ...bars.map(q => q.s)), mid = y + 900 + bars.length * 32; bars.forEach((q, k) => { const yy = y + 650 + k * 64; put(g, `Season ${q.n}`, 217, yy + 34, 34, { color: COFFEE }); g.fillStyle = COFFEE; g.beginPath(); g.roundRect(385, yy + 4, Math.max(8, 390 * q.s / max), 36, [0, 4, 4, 0]); g.fill(); put(g, `${Math.floor(q.s / 3600).toLocaleString('en')} h`, 400 + 390 * q.s / max, yy + 34, 34, { weight: 600, wide: 150 }); });
      if (s.job) { stamp(g, 480, mid - 40, Math.max(0, Math.min(1, (pos - l.end + 60) / 40)), 'Known on board as', s.job[0]); put(g, s.job[1], 217, mid + 112, 40, { wide: 700 }); } else { put(g, 'Thank you for flying with us.', 217, mid - 10, 50, { weight: 600, wide: 720 }); }
      put(g, 'play.ccasmp.com', 217, y + 1215, 52, { weight: 700 }); if (logo) g.drawImage(logo, 800, y + 1110, 130, 130);
    },
  };

  function draw(g, t) {
    const pos = l.pos(t), top = pos - PEN, x = l.pen(pos), at = q => q - pos + PEN; g.clearRect(0, 0, W, H); g.fillStyle = INK; g.fillRect(0, 0, W, H);
    g.fillStyle = PAPER; g.fillRect(60, 0, 960, 1560); g.save(); g.beginPath(); g.rect(60, 0, 960, 1560); g.clip();
    g.fillStyle = INK; for (let q = Math.floor(top / 64) * 64; q < top + 1600; q += 64) for (const e of [88, 992]) { g.beginPath(); g.arc(e, at(q), 9.5, 0, 7); g.fill(); }
    g.save(); g.beginPath(); g.rect(60, 0, 960, PEN - 20); g.clip(); g.translate(0, PEN - pos); for (const i of l.items) if (i.y < pos && (i.kind === 'trace' || i.y + 1400 > top)) show[i.kind](g, i, top, pos, pos); g.restore();
    g.strokeStyle = RED; g.lineWidth = 7; g.lineJoin = g.lineCap = 'round'; g.beginPath(); for (let q = Math.max(0, top - 30); q < pos; q += 5) { const e = l.pen(q); g.lineTo(e, at(q) + sag(e)); } g.lineTo(x, PEN + sag(x)); g.stroke();
    const dark = g.createLinearGradient(0, 0, 0, 150); [[0, .5], [.25, .3], [.5, .14], [.75, .04], [1, 0]].forEach(([k, v]) => dark.addColorStop(k, `rgb(43 26 16 / ${v})`)); g.fillStyle = dark; g.fillRect(60, 0, 960, 150); g.restore();
    // the pen's arm
    const px = x, py = PEN + sag(x); g.save(); g.shadowColor = 'rgb(43 26 16 / .4)'; g.shadowBlur = 14; g.shadowOffsetY = 12; g.fillStyle = BRASS; const a = Math.atan2(1600 - py, 1010 - px), c = Math.cos(a), d = Math.sin(a); g.beginPath(); g.moveTo(px, py); g.lineTo(px + 34 * c + 9 * d, py + 34 * d - 9 * c); g.lineTo(1010 + 17 * d, 1600 - 17 * c); g.lineTo(1010 - 17 * d, 1600 + 17 * c); g.lineTo(px + 34 * c - 9 * d, py + 34 * d + 9 * c); g.closePath(); g.fill(); g.restore();
    g.fillStyle = INK; g.beginPath(); g.moveTo(px, py); g.lineTo(px + 34 * c + 9 * d, py + 34 * d - 9 * c); g.lineTo(px + 34 * c - 9 * d, py + 34 * d + 9 * c); g.closePath(); g.fill();
    // the roller turns with the paper
    const r = g.createLinearGradient(0, 1500, 0, 1610); [[0, '#7d5218'], [.18, '#c98d33'], [.36, '#f3cf86'], [.6, BRASS], [1, '#6b4414']].forEach(([k, v]) => r.addColorStop(k, v)); g.fillStyle = r; g.fillRect(30, 1500, 1020, 110);
    g.strokeStyle = 'rgb(43 26 16 / .3)'; g.lineWidth = 2; for (let k = 0; k < 14; k++) { const u = ((k * 26 - pos) % 364 + 364) % 364 / 364, yy = 1555 - 55 * Math.cos(u * Math.PI); g.beginPath(); g.moveTo(30, yy); g.lineTo(1050, yy); g.stroke(); }
    g.fillStyle = INK; g.fillRect(0, 1610, W, 310); g.fillStyle = BRASS; g.fillRect(0, 1610, W, 6);
    // the counter
    const trace = l.items.find(i => i.kind === 'trace'), i = trace && pos >= trace.top - 40 && pos < trace.top + (trace.to - trace.from) * STEP + 40 ? Math.round((pos - trace.top) / STEP) + trace.from : -1, day = i >= 0 && new Date(Date.parse(s.start + 'T12:00:00Z') + Math.max(0, i) * 864e5).toISOString().slice(0, 10);
    put(g, day ? short(day) : s.name, 90, 1725, 56, { weight: 600, color: CREAM, wide: 400, least: 34 }); put(g, day ? date(day, { weekday: 'long' }) : 'on record', 92, 1780, 36, { color: '#d9bd97' });
    const v = l.hours(pos) * Math.floor(s.total / 3600) / (s.total / 3600) + 1e-6, digits = Math.max(4, String(Math.floor(s.total / 3600)).length); for (let k = 0; k < digits; k++) {
      const u = 10 ** k, w = 76, bx = 990 - (k + 1) * (w + 8), whole = Math.floor(v / u), roll = k ? Math.max(0, (v % u) / u * u - u + 1) : v % 1, cur = whole % 10; g.save(); g.beginPath(); g.roundRect(bx, 1660, w, 112, 8); g.fillStyle = CREAM; g.fill(); g.clip();
      const turn = roll < 0 ? 0 : t >= l.land ? 0 : roll; for (const [e, o] of [[cur, 0], [(cur + 1) % 10, 1]]) put(g, String(e), bx + w / 2, 1748 + (o - turn) * 112, 86, { weight: 700, align: 'center' });
      const sh = g.createLinearGradient(0, 1660, 0, 1772); [[0, .4], [.2, .08], [.5, 0], [.8, .08], [1, .4]].forEach(([q, z]) => sh.addColorStop(q, `rgb(43 26 16 / ${z})`)); g.fillStyle = sh; g.fillRect(bx, 1660, w, 112); g.restore();
    }
    put(g, 'hours', 984, 1822, 36, { color: '#d9bd97', align: 'right' }); if (t < l.length) put(g, "Music: Groovin' by Peyruis, CC BY 3.0", 92, 1882, 28, { color: '#d9bd97' });
  }
  return { story: s, strip: l, length: l.length, draw, W, H };
}

/** Films the recorder in real time. Resolves with a file, or null when the browser can't or the page was left. */
export async function film(rec, name, tell, tune) {
  const type = typeof MediaRecorder !== 'undefined' && (tune ? ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4;codecs=avc1.42E028,mp4a.40.2', 'video/mp4;codecs=avc1.640028,opus', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'] : ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.42E028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm']).find(q => MediaRecorder.isTypeSupported(q)), c = document.createElement('canvas'); if (!type || !c.captureStream) return null;
  c.width = rec.W; c.height = rec.H; const g = c.getContext('2d', { alpha: false }); rec.draw(g, 0); const see = c.captureStream(30), x = tune && new AudioContext(), src = x && x.createBufferSource();
  if (x) { const d = x.createMediaStreamDestination(); src.buffer = tune; src.connect(d); see.addTrack(d.stream.getAudioTracks()[0]); await x.resume(); }
  const m = new MediaRecorder(see, { mimeType: type, videoBitsPerSecond: 9e6, audioBitsPerSecond: 192e3 }), parts = []; m.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
  const done = new Promise(ok => { m.onstop = ok; }); let left = document.hidden; const away = () => { if (document.hidden) left = true; }; document.addEventListener('visibilitychange', away); m.start(500); if (src) src.start(); const from = performance.now();
  // a timer, because browsers slow down animation frames in a window that is half covered
  await new Promise(ok => { const clock = setInterval(() => { const t = (performance.now() - from) / 1000; rec.draw(g, Math.min(t, rec.length)); tell(Math.min(1, t / rec.length)); if (left || t >= rec.length) { clearInterval(clock); ok(); } }, 1000 / 30); });
  m.stop(); await done; if (x) x.close(); document.removeEventListener('visibilitychange', away); return left ? null : new File([new Blob(parts, { type })], `${name}-2026.${type.startsWith('video/mp4') ? 'mp4' : 'webm'}`, { type: type.split(';')[0] });
}
