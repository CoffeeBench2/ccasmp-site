// The Season 3 world from above. Drawn on a canvas from 512 px tiles; world x and z are blocks.
export const BORDER = 30000, MIN = 0.0115, MAX = 1.6;              // pixels per block
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
/** The finest picture that is not wasted at this zoom: the first level whose pixel is at least one screen pixel. */
export const level = (levels, zoom, dpr = 1) => { const i = levels.findIndex(l => l.blocks * zoom * dpr >= 1); return i < 0 ? levels.length - 1 : i; };
/** Zooms around a point of the screen: the block under it stays under it. */
export const zoomAt = (v, px, py, w, h, zoom) => {
  const z = clamp(zoom, MIN, MAX), x = v.x + (px - w / 2) / v.zoom, y = v.z + (py - h / 2) / v.zoom;
  return keep({ x: x - (px - w / 2) / z, z: y - (py - h / 2) / z, zoom: z });
};
export const keep = v => ({ x: clamp(v.x, -BORDER, BORDER), z: clamp(v.z, -BORDER, BORDER), zoom: clamp(v.zoom, MIN, MAX) });
/** "-1035 -1799", "x -1035, z -1799" or "-1035 72 -1799" (the game's own order, the middle one is the height). */
export const parsePlace = s => { const n = (String(s).match(/-?\d+(?:\.\d+)?/g) || []).map(Number); return n.length === 2 ? { x: n[0], z: n[1] } : n.length === 3 ? { x: n[0], z: n[2] } : null; };
export const readHash = h => { const m = /^#(-?\d+),(-?\d+),(\d*\.?\d+)$/.exec(h); return m ? keep({ x: +m[1], z: +m[2], zoom: +m[3] }) : null; };
export const PLACES = [{ name: 'Spawn', x: -1035, z: -1799 }, { name: 'Arena', x: -11250, z: 13300 }, { name: 'Crash site', x: 22616, z: -14120 }];

if (typeof document !== 'undefined' && document.querySelector('#map')) start();

async function start() {
  const box = document.querySelector('#map'), c = box.querySelector('canvas'), g = c.getContext('2d'), at = document.querySelector('#at'), msg = document.querySelector('#msg');
  let info, v = readHash(location.hash) || { x: PLACES[0].x, z: PLACES[0].z, zoom: 0.06 }, w = 0, h = 0, dpr = 1, queued = false, hashAt = 0; const tiles = new Map();
  try { const r = await fetch('map/map.json'); if (!r.ok) throw new Error(r.status); info = await r.json(); }
  catch { msg.textContent = "The map can't be loaded right now. Try again in a minute."; return; }

  const draw = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  const X = x => (x - v.x) * v.zoom + w / 2, Z = z => (z - v.z) * v.zoom + h / 2;
  function tile(l, x, y) {
    const k = `${l}_${x}_${y}`; let t = tiles.get(k);
    if (!t) { t = new Image(); t.decoding = 'async'; t.onload = () => { t.ok = true; draw(); }; t.src = `map/${k}.webp`; tiles.set(k, t); }
    return t.ok ? t : null;
  }
  function layer(l) {
    const s = info.levels[l], side = info.tile * s.blocks, px = side * v.zoom;
    const a = clamp(Math.floor((v.x - w / 2 / v.zoom - info.x) / side), 0, s.cols), b = clamp(Math.ceil((v.x + w / 2 / v.zoom - info.x) / side), 0, s.cols);
    const d = clamp(Math.floor((v.z - h / 2 / v.zoom - info.z) / side), 0, s.rows), e = clamp(Math.ceil((v.z + h / 2 / v.zoom - info.z) / side), 0, s.rows);
    for (let y = d; y < e; y++) for (let x = a; x < b; x++) {
      if (s.none?.includes(`${x}_${y}`)) continue;
      const t = tile(l, x, y); if (t) g.drawImage(t, X(info.x + x * side), Z(info.z + y * side), t.width / info.tile * px + .5, t.height / info.tile * px + .5);
    }
  }
  function paint() {
    queued = false; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#1c120b'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2b1f16'; g.fillRect(X(-BORDER), Z(-BORDER), BORDER * 2 * v.zoom, BORDER * 2 * v.zoom);
    g.imageSmoothingEnabled = v.zoom * info.levels[0].blocks < 2; const l = level(info.levels, v.zoom, dpr);
    if (l !== info.levels.length - 1) layer(info.levels.length - 1);               // the coarse picture first, so nothing flashes empty
    layer(l);
    g.strokeStyle = '#d79a3c'; g.lineWidth = 2; g.strokeRect(X(-BORDER), Z(-BORDER), BORDER * 2 * v.zoom, BORDER * 2 * v.zoom);
    g.font = '600 15px Outfit, "Segoe UI", sans-serif'; g.textBaseline = 'middle';
    for (const p of PLACES) {
      const x = X(p.x), y = Z(p.z); if (x < -90 || y < -20 || x > w + 20 || y > h + 20) continue;
      g.beginPath(); g.arc(x, y, 6, 0, 7); g.fillStyle = '#a8402b'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fffaf0'; g.stroke();
      g.lineWidth = 4; g.strokeStyle = 'rgb(28 18 11 / .85)'; g.lineJoin = 'round'; g.strokeText(p.name, x + 12, y); g.fillStyle = '#fffaf0'; g.fillText(p.name, x + 12, y);
    }
    clearTimeout(hashAt); hashAt = setTimeout(() => history.replaceState(null, '', `#${Math.round(v.x)},${Math.round(v.z)},${+v.zoom.toFixed(3)}`), 300);
  }
  const say = (x, z) => { at.textContent = `x ${Math.round(x)}  z ${Math.round(z)}`; };
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); w = c.clientWidth; h = c.clientHeight; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); draw(); };
  const go = n => { v = keep(n); say(v.x, v.z); draw(); };
  const step = f => go(zoomAt(v, w / 2, h / 2, w, h, v.zoom * f));

  const fingers = new Map(); let gap = 0;
  const spot = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); fingers.set(e.pointerId, spot(e)); gap = 0; c.classList.add('held'); });
  c.addEventListener('pointermove', e => {
    const [x, y] = spot(e), was = fingers.get(e.pointerId);
    if (was && fingers.size === 1) v = keep({ ...v, x: v.x - (x - was[0]) / v.zoom, z: v.z - (y - was[1]) / v.zoom });
    if (was) fingers.set(e.pointerId, [x, y]);
    if (fingers.size === 2) { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) v = zoomAt(v, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, w, h, v.zoom * d / gap); gap = d; }
    say(v.x + (x - w / 2) / v.zoom, v.z + (y - h / 2) / v.zoom); if (was) draw();
  });
  for (const k of ['pointerup', 'pointercancel']) c.addEventListener(k, e => { fingers.delete(e.pointerId); gap = 0; if (!fingers.size) c.classList.remove('held'); });
  c.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = spot(e); v = zoomAt(v, x, y, w, h, v.zoom * Math.exp(-clamp(e.deltaY, -240, 240) * .0022)); draw(); }, { passive: false });
  c.addEventListener('keydown', e => {
    const d = 90 / v.zoom, k = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[e.key];
    if (k) go({ ...v, x: v.x + k[0], z: v.z + k[1] }); else if (e.key === '+' || e.key === '=') step(1.5); else if (e.key === '-') step(1 / 1.5); else return;
    e.preventDefault();
  });
  document.querySelector('#in').addEventListener('click', () => step(1.6)); document.querySelector('#out').addEventListener('click', () => step(1 / 1.6));
  for (const b of document.querySelectorAll('[data-place]')) b.addEventListener('click', () => { const p = PLACES.find(q => q.name === b.dataset.place); go({ x: p.x, z: p.z, zoom: Math.max(v.zoom, .12) }); });
  document.querySelector('#find').addEventListener('submit', e => {
    e.preventDefault(); const p = parsePlace(e.target.elements.place.value); msg.textContent = '';
    if (!p) msg.textContent = 'Type two numbers, like -1035 -1799.'; else if (Math.abs(p.x) > BORDER || Math.abs(p.z) > BORDER) msg.textContent = 'That is outside the world border (30,000 blocks each way).'; else go({ ...p, zoom: Math.max(v.zoom, .4) });
  });
  document.querySelector('#when').textContent = new Date(info.date + 'T00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  addEventListener('hashchange', () => { const n = readHash(location.hash); if (n) go(n); });
  new ResizeObserver(size).observe(c); size(); say(v.x, v.z);
}
