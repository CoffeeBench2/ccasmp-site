// The New Year crate in 3D: a Create line with a belt and a mechanical arm, made from the game's own block models (ccasmp-gift/mesh.py).
// gift3d(canvas) -> { deal(prizes, onDrop), finish(), stop() }. Throws where WebGL is missing.
import { mul, turn } from './mat.js?v=dbaa5f863a';

const VERT = `
attribute vec3 p; attribute vec2 t; attribute vec3 n; attribute float s, g;
uniform mat4 view, part[12]; varying vec2 uv; varying vec3 lit;
void main() {
  mat4 m = part[int(g + .5)]; vec3 N = normalize(mat3(m) * n);
  float sun = max(dot(N, normalize(vec3(-.55, .62, .56))), 0.);
  lit = (mix(vec3(.56, .44, .44), vec3(.84, .74, .74), N.y * .5 + .5) + sun * vec3(.66, .47, .25)) * s;
  uv = t; gl_Position = view * m * vec4(p / 256., 1.);
}`, FRAG = `
precision mediump float; uniform sampler2D tex; varying vec2 uv; varying vec3 lit;
void main() { vec4 c = texture2D(tex, uv); if (c.a < .4) discard; gl_FragColor = vec4(c.rgb * lit, 1.); }`,
// things on the belt, the belt itself and dust: corners worked out here, colour = tint and how solid
FLAT = `attribute vec3 p; attribute vec2 t; attribute vec4 c; uniform mat4 view; varying vec2 uv; varying vec4 k; void main() { uv = t; k = c; gl_Position = view * vec4(p, 1.); }`,
INK = `precision mediump float; uniform sampler2D tex; uniform float plain; varying vec2 uv; varying vec4 k;
void main() { vec4 c = plain > .5 ? vec4(1.) : texture2D(tex, uv); if (c.a < .08) discard; gl_FragColor = vec4(c.rgb / c.a * k.rgb, 1.) * c.a * k.a; }`;

const move = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1], size = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
const chain = (...m) => m.reduce(mul), rx = a => turn([1, 0, 0], a), ry = a => turn([0, 1, 0], a), rz = a => turn([0, 0, 1], a);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
const rest = t => t < .22 ? t * t / .22 / .22 * .12 : 1 - .88 * Math.pow(1 - (t - .22) / .78, 2.6);     // the belt: quick start, long slow end
const luck = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

const TOP = .8125, MID = .5, GAP = 1.06, BIG = .8, ARM = [.5, 0, -1.5], K = 1.5, CRATE = [2.2, 1, -1.5], COINS = 21, THINGS = 21;
const S1 = .875 * K, L1 = .875 * K, L2 = .9375 * K, CLAW = .66 * K;                                        // the arm's measures, as in the game, one and a half times as big

/** Puts the claw at a point: turn of the base and the three joints. */
function reach([x, y, z]) {
  const dx = x - ARM[0], dz = z - ARM[2], r = Math.hypot(dx, dz), h = y + CLAW - S1, d = clamp(Math.hypot(r, h), .4, L1 + L2 - .01);
  const up = Math.atan2(h, r), a = up + Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), b = -Math.PI + Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1));
  return { yaw: Math.atan2(-dx, -dz), a, b, c: -Math.PI / 2 - a - b };
}

export async function gift3d(canvas) {
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true }); if (!gl) throw new Error('no WebGL');
  const pic = async u => { const i = new Image(); i.src = u; await i.decode(); return i; };
  const [bin, atlas, belt, things] = await Promise.all([fetch('ship/gift.bin.gz').then(r => { if (!r.ok) throw new Error(r.status); return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); }), pic('ship/gift.webp'), pic('ship/gift-belt.webp'), pic('ship/gift-items.webp')]);
  const make = (v, f) => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'shader'); return p; };
  const solid = make(VERT, FRAG), flat = make(FLAT, INK), U = (p, n) => gl.getUniformLocation(p, n), A = (p, n) => gl.getAttribLocation(p, n);
  const uView = U(solid, 'view'), uPart = U(solid, 'part'), fView = U(flat, 'view'), fPlain = U(flat, 'plain');
  const tex = (img, wrap, smooth) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!smooth); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, smooth ? gl.LINEAR : gl.NEAREST], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const tAtlas = tex(atlas, gl.CLAMP_TO_EDGE), tBelt = tex(belt, gl.REPEAT), tThings = tex(things, gl.CLAMP_TO_EDGE, true);
  const mesh = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, mesh); gl.bufferData(gl.ARRAY_BUFFER, bin, gl.STATIC_DRAW);
  const faces = bin.byteLength / 64, most = Math.max(faces, 400), idx = new Uint16Array(most * 6); for (let i = 0; i < most; i++) idx.set([0, 1, 2, 0, 2, 3].map(k => i * 4 + k), i * 6);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
  const quads = gl.createBuffer(); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);

  // ---- what happens when. Everything follows from the clock, so a slow phone shows the same story with fewer pictures.
  const t0 = performance.now(), LAND = 1.9; let plan = null, over = false, raf = 0, now = 0, dust = [], coins = [], landed = false;
  const idle = t => t * .42 + 3;                                              // how far the belt has come, in things
  function deal(prizes, onDrop) {
    now = (performance.now() - t0) / 1000;
    const wait = Math.max(0, LAND + .5 - now), runs = [1.25, 1.9, 1.7, 1.7, 2.5], skip = [4, 9, 8, 8, 11], list = [COINS, ...prizes]; let t = now + wait, from = idle(t), at = Math.ceil(from);
    plan = { start: t, picks: list.map((what, i) => { at += skip[i]; const p = { what, at, from, t, run: runs[i], onDrop, told: false }; from = at; t += runs[i] + 1.05; return p; }) }; plan.end = t + .9;
  }
  /** Where the belt is and what the arm does at time t. */
  function story(t) {
    const home = [.5, TOP + 1.25, .5]; if (!plan || t < plan.start) return { belt: idle(t), claw: [home[0] + Math.sin(t * .9) * .12, home[1] + Math.sin(t * 1.3) * .05, home[2]], grip: 1 };
    let k = plan.picks.findLastIndex(p => t >= p.t); const p = plan.picks[k], u = t - p.t, belt = mix(p.from, p.at, rest(clamp(u / p.run))), s = u - p.run, last = plan.picks[k - 1];
    const back = t - (last ? p.t : -9), low = [.5, TOP + .5, .5], lift = [.5, TOP + 1.35, .5], drop = [CRATE[0], CRATE[1] + 1.55, CRATE[2]], go = (a, b, v) => a.map((q, i) => mix(q, b[i], soft(clamp(v))));
    if (s < 0) return { belt, claw: go(drop, home, back / .6), grip: 1 };
    if (s < .26) return { belt, claw: go(home, low, s / .26), grip: 1 - clamp((s - .18) / .08) };
    if (s < .5) return { belt, claw: go(low, lift, (s - .26) / .24), grip: 0, hold: p.what };
    if (s < .95) { const c = go(lift, drop, (s - .5) / .45); return { belt, claw: c, grip: 0, hold: p.what }; }
    return { belt, claw: k === plan.picks.length - 1 ? go(drop, home, (s - 1.3) / .7) : drop, grip: clamp((s - .95) / .08) };
  }
  const gone = (i, t) => plan?.picks.some(p => p.at === i && t >= p.t + p.run + .26);
  const on = i => plan?.picks.find(p => p.at === i)?.what ?? Math.floor(luck(i) * THINGS);

  function frame() {
    now = (performance.now() - t0) / 1000; const t = over && plan ? plan.end + 9 + (now % 60) : now, dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr); if (!w || !h) { raf = requestAnimationFrame(frame); return; }
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    // the camera: in front, a little above, far enough away that both tunnels are in the picture
    const asp = w / h, f = 1 / Math.tan(.27), d = Math.max(4.75 * f / asp, 2.55 * f) + 1.2, near = 2, far = 60, n = 1 / (near - far);
    const view = chain([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * n, -1, 0, 0, 2 * far * near * n, 0], move(0, .12, -d), rx(.36), ry(.13), rz(Math.sin(t * .7) * .006), move(-.62, -1.45, .7));
    const right = [view[0], view[4], view[8]], len = Math.hypot(...right), R = right.map(v => v / len);

    const st = story(t), j = reach(st.claw), fall = clamp(t / LAND), y = CRATE[1] + 7 * (1 - fall) * (1 - fall * .25), sway = Math.sin(t * 2.3) * .09 * (1 - fall), down = t - LAND, puff = plan ? plan.picks.map(p => t - p.t - p.run - 1.2).find(v => v > 0 && v < .22) : undefined;
    const squash = down > 0 && down < .3 ? 1 - .14 * Math.sin(down / .3 * Math.PI) : puff ? 1 - .07 * Math.sin(puff / .22 * Math.PI) : 1, open = plan && t > plan.start - .25, hide = size(0);
    const crate = chain(move(CRATE[0] + sway * 2, y, CRATE[2]), rz(sway), size(1.15 * (2 - squash), 1.15 * squash, 1.15 * (2 - squash))), chute = down > 1.1 ? hide : chain(move(CRATE[0] + sway * 2 + Math.max(0, down) * 1.6, y + 2.75 - clamp(down / .9) * 1.9, CRATE[2] - Math.max(0, down) * 1.3), rz(sway - Math.max(0, down) * .35), size(1 - clamp((down - .5) / .6), 1 - clamp(down / 1.1) * .8, 1 - clamp((down - .5) / .6)));
    const base = chain(move(ARM[0], .75 * K, ARM[2]), ry(j.yaw)), low = chain(base, move(0, .125 * K, 0), rx(j.a)), upA = chain(low, move(0, 0, -L1), rx(j.b)), head = chain(upA, move(0, 0, -L2), rx(j.c)), S = size(K), claw = s => chain(head, move(0, s * (.06 + .09 * st.grip) * K, -.375 * K), rx(s * -.35 * st.grip), S);
    const parts = [move(0, 0, 0), open ? hide : crate, open ? crate : hide, chute, chain(base, S), chain(low, S), chain(upA, S), chain(head, S), claw(1), claw(-1), chain(move(ARM[0], .5 * K, ARM[2]), ry(t * 1.6), S), chain(move(ARM[0], 0, ARM[2]), S)];
    gl.useProgram(solid); gl.disable(gl.BLEND); gl.bindBuffer(gl.ARRAY_BUFFER, mesh);
    for (const [name, c, type, norm, at] of [['p', 3, gl.SHORT, false, 0], ['t', 2, gl.UNSIGNED_SHORT, true, 6], ['n', 3, gl.BYTE, true, 10], ['s', 1, gl.UNSIGNED_BYTE, true, 13], ['g', 1, gl.UNSIGNED_BYTE, false, 14]]) { const a = A(solid, name); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, c, type, norm, 16, at); }
    gl.uniformMatrix4fv(uView, false, view); gl.uniformMatrix4fv(uPart, false, new Float32Array(parts.flat())); gl.bindTexture(gl.TEXTURE_2D, tAtlas); gl.drawElements(gl.TRIANGLES, faces * 6, gl.UNSIGNED_SHORT, 0);

    // ---- flat things
    const go = st.belt * GAP, V = [], face = (c, uv, k) => c.forEach((p, i) => V.push(...p, ...uv[i], ...k)), paint = (texture, plain) => { if (!V.length) return; gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.DYNAMIC_DRAW); if (texture) gl.bindTexture(gl.TEXTURE_2D, texture); gl.uniform1f(fPlain, plain ? 1 : 0); gl.drawElements(gl.TRIANGLES, V.length / 36 * 6, gl.UNSIGNED_SHORT, 0); V.length = 0; };
    gl.useProgram(flat); gl.enable(gl.BLEND); gl.bindBuffer(gl.ARRAY_BUFFER, quads); for (const [name, c, at] of [['p', 3, 0], ['t', 2, 12], ['c', 4, 20]]) { const a = A(flat, name); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, c, gl.FLOAT, false, 36, at); } for (const n of ['g', 'n', 's']) { const a = A(solid, n); if (a > 2) gl.disableVertexAttribArray(a); } gl.uniformMatrix4fv(fView, false, view);
    face([[-4, TOP + .004, 15 / 16], [5, TOP + .004, 15 / 16], [5, TOP + .004, 1 / 16], [-4, TOP + .004, 1 / 16]], [[1 / 16, go], [1 / 16, go - 9], [15 / 16, go - 9], [15 / 16, go]], [1.02, .93, .88, 1]); paint(tBelt);
    const cell = i => { const a = i % 8 / 8, b = Math.floor(i / 8) / 3, e = .004; return [[a + e, b + 1 / 3 - e], [a + 1 / 8 - e, b + 1 / 3 - e], [a + 1 / 8 - e, b + e], [a + e, b + e]]; };
    const stand = (what, x, yy, z, s, tilt = 0, a = 1) => { const c = Math.cos(tilt), q = Math.sin(tilt), r = (u, v) => { const g = u * c - v * q, m = u * q + v * c; return [x + R[0] * g * s, yy + s / 2 + m * s + R[1] * g * s, z + R[2] * g * s]; }; face([r(-.5, -.5), r(.5, -.5), r(.5, .5), r(-.5, .5)], cell(what), [1.06, 1, .95, a]); };
    const first = Math.ceil(st.belt - 4.3), lastI = Math.floor(st.belt + 4.3), seen = [];
    for (let i = first; i <= lastI; i++) if (!gone(i, t)) seen.push([i, MID + go - i * GAP]);
    gl.depthMask(false); for (const [, x] of seen) { const s = .36; for (const [g, a] of [[1, .13], [.72, .15]]) face([[x - s * g, TOP + .009, .5 + s * .7 * g], [x + s * g, TOP + .009, .5 + s * .7 * g], [x + s * g, TOP + .009, .5 - s * .7 * g], [x - s * g, TOP + .009, .5 - s * .7 * g]], cell(0), [.08, .04, .03, a]); } paint(null, true); gl.depthMask(true);
    for (const [i, x] of seen) stand(on(i), x, TOP, .5, BIG);
    if (st.hold !== undefined) stand(st.hold, st.claw[0], st.claw[1] - .52, st.claw[2] + .03, BIG);
    plan?.picks.forEach((p, i) => { const v = t - p.t - p.run - .95; if (v >= 0 && v < .25) stand(p.what, CRATE[0], CRATE[1] + 1.03 - 9 * v * v, CRATE[2] + .03, BIG * (1 - v * 1.5), v * 1.5);
      if (!p.told && v >= .25) { p.told = true; p.onDrop(i); if (i === 0 && !over) coins = [...Array(11)].map((_, k) => ({ t, k, a: luck(k + 50) * 6.28, v: 2.6 + luck(k + 80) * 1.6, r: .25 + luck(k + 99) * .5 })); } });
    coins = coins.filter(c => t - c.t < 1.5); for (const c of coins) { const v = t - c.t, yy = CRATE[1] + 1.1 + c.v * v - 3.9 * v * v; if (yy > CRATE[1] + .6) stand(c.k % 3 ? COINS + 2 : COINS + 1 - c.k % 2, CRATE[0] + Math.cos(c.a) * c.r * v, yy, CRATE[2] + .3 + Math.sin(c.a) * c.r * v, .34, v * 5 * (c.k % 2 ? 1 : -1)); }
    paint(tThings);
    if (down > 0 && !landed) { landed = true; if (!over) dust = [...Array(26)].map((_, k) => ({ t, a: k / 26 * 6.28 + luck(k), v: .9 + luck(k + 9) * .9, s: .07 + luck(k + 20) * .09 })); }
    dust = dust.filter(p => t - p.t < .8); gl.depthMask(false); for (const p of dust) { const v = t - p.t, e = 1 - Math.pow(1 - v / .8, 2), x = CRATE[0] + Math.cos(p.a) * (.6 + p.v * e * .8), z = CRATE[2] + Math.sin(p.a) * (.6 + p.v * e * .5), yy = CRATE[1] + .05 + e * .25, s = p.s * (1 + e * .6); face([[x - R[0] * s, yy - s, z - R[2] * s], [x + R[0] * s, yy - s, z + R[2] * s], [x + R[0] * s, yy + s, z + R[2] * s], [x - R[0] * s, yy + s, z - R[2] * s]], cell(0), [.96, .9, .8, .75 * (1 - v / .8)]); } paint(null, true); gl.depthMask(true);
    for (const n of ['p', 't', 'c']) gl.disableVertexAttribArray(A(flat, n));
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return { deal, get done() { return plan && (performance.now() - t0) / 1000 > plan.end; }, finish() { over = true; plan?.picks.forEach((p, i) => { if (!p.told) { p.told = true; p.onDrop(i); } }); }, stop() { cancelAnimationFrame(raf); gl.getExtension('WEBGL_lose_context')?.loseContext(); } };
}
