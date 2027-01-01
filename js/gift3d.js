// The New Year crate in 3D. Every block and item is the game's own model (ccasmp-gift/mesh.py), and things lie, turn and
// swing by the same numbers as in Create: items on the belt, the joints of the arm, the flaps of the funnels.
// gift3d(canvas) -> { deal(prizes, onDrop), finish(), stop() }. Throws where WebGL 2 is missing.
import { mul, turn } from './mat.js?v=01db155ad8';

const SCENE = `#version 300 es
in vec3 p; in vec2 t; in vec3 n; in float s; uniform mat4 view, sun, m; out vec2 uv; out vec3 N; out vec4 sh; out float ao;
void main() { vec4 w = m * vec4(p / 1024., 1.); N = mat3(m) * n; uv = t; ao = s; sh = sun * (w + vec4(normalize(N) * .03, 0.)); gl_Position = view * w; }`,
INK = `#version 300 es
precision highp float; precision highp sampler2DShadow; uniform sampler2D tex; uniform sampler2DShadow shade; uniform vec3 to; in vec2 uv; in vec3 N; in vec4 sh; in float ao; out vec4 o;
void main() {
  vec4 c = texture(tex, uv); if (c.a < .5) discard; vec3 n = normalize(N), q = sh.xyz * .5 + .5; float l = max(dot(n, to), 0.), k = 0.;
  for (int i = 0; i < 9; i++) k += texture(shade, vec3(q.xy + (vec2(i % 3, i / 3) - 1.) * 1.1 / 2048., q.z - .0016)); k /= 9.;
  vec3 a = pow(c.rgb, vec3(2.2)), sky = mix(vec3(.26, .17, .15), vec3(.50, .47, .56), n.y * .5 + .5) * ao * ao;
  a *= sky + vec3(1.75, 1.34, .92) * l * k; a = a / (1. + a * .22); o = vec4(pow(a, vec3(1. / 2.2)), 1.);
}`,
DARK = `#version 300 es
in vec3 p; in vec2 t; uniform mat4 sun, m; out vec2 uv; void main() { uv = t; gl_Position = sun * m * vec4(p / 1024., 1.); }`,
HOLE = `#version 300 es
precision mediump float; uniform sampler2D tex; in vec2 uv; void main() { if (texture(tex, uv).a < .5) discard; }`,
PUFF = `#version 300 es
in vec3 p; in vec4 c; uniform mat4 view; out vec4 k; void main() { k = c; gl_Position = view * vec4(p, 1.); }`,
SOFT = `#version 300 es
precision mediump float; in vec4 k; out vec4 o; void main() { o = vec4(k.rgb * k.a, k.a); }`;

const move = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1], size = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
const chain = (...m) => m.reduce(mul), rx = a => turn([1, 0, 0], a), ry = a => turn([0, 1, 0], a), rz = a => turn([0, 0, 1], a), PI = Math.PI;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
const rest = t => t < .22 ? t * t / .22 / .22 * .12 : 1 - .88 * Math.pow(1 - (t - .22) / .78, 2.6);     // the belt: quick start, long slow end
const luck = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

const GAP = 1, ARM = [.5, -.5], CRATE = [1.5, 0, -.5], THINGS = 21, COINS = 21, LAND = 1.9, L1 = .875, L2 = .9375, SHOULDER = .875;
const HOLD = b => b ? .5625 : .625, LIES = b => b ? .9375 : .84375;              // how far below the wrist a thing hangs, and how high it lies on the belt

/** The turn of the arm's foot and its three joints for a wrist at this point, the claw straight down. */
function reach(x, y, z) {
  const dx = x - ARM[0], dz = z - ARM[1], r = Math.hypot(dx, dz), h = y - SHOULDER, d = clamp(Math.hypot(r, h), .2, L1 + L2 - .005);
  const a = Math.atan2(h, r) + Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), b = Math.acos(clamp((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2), -1, 1)) - PI;
  return { yaw: Math.atan2(-dx, -dz), a, b, c: -PI / 2 - a - b };
}

export async function gift3d(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true }); if (!gl) throw new Error('no WebGL 2');
  const ok = r => { if (!r.ok) throw new Error(r.status); return r; }, pic = async u => { const i = new Image(); i.src = u; await i.decode(); return i; };
  const [info, bin, atlas, belt] = await Promise.all([fetch('ship/gift.json').then(ok).then(r => r.json()), fetch('ship/gift.bin.gz').then(ok).then(r => new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), pic('ship/gift.webp'), pic('ship/gift-belt.webp')]);
  const make = (v, f) => { const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); gl.attachShader(p, o); } ['p', 't', 'n', 's', 'c'].forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'shader'); return p; };
  const main = make(SCENE, INK), dark = make(DARK, HOLE), puff = make(PUFF, SOFT), U = (p, n) => gl.getUniformLocation(p, n);
  const u = { view: U(main, 'view'), sun: U(main, 'sun'), m: U(main, 'm'), to: U(main, 'to'), shade: U(main, 'shade'), dSun: U(dark, 'sun'), dM: U(dark, 'm'), pView: U(puff, 'view') };
  const tex = (img, wrap) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const tAtlas = tex(atlas, gl.CLAMP_TO_EDGE), tBelt = tex(belt, gl.REPEAT);
  const tShade = gl.createTexture(), fbo = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, tShade); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, 2048, 2048);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tShade, 0); gl.drawBuffers([gl.NONE]); gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const faces = bin.byteLength / 64, idx = new Uint16Array(Math.max(faces, 200) * 6); for (let i = 0; i * 6 < idx.length; i++) idx.set([0, 1, 2, 0, 2, 3].map(k => i * 4 + k), i * 6);
  const ebo = gl.createBuffer(), vao = [0, 1, 2].map(() => gl.createVertexArray()), vbo = [0, 1, 2].map(() => gl.createBuffer());
  const point = (v, list) => { gl.bindVertexArray(vao[v]); gl.bindBuffer(gl.ARRAY_BUFFER, vbo[v]); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ebo); for (const [i, c, type, norm, stride, at] of list) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, c, type, norm, stride, at); } };
  point(0, [[0, 3, gl.SHORT, false, 16, 0], [1, 2, gl.UNSIGNED_SHORT, true, 16, 6], [2, 3, gl.BYTE, true, 16, 10], [3, 1, gl.UNSIGNED_BYTE, true, 16, 13]]); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW); gl.bufferData(gl.ARRAY_BUFFER, bin, gl.STATIC_DRAW);
  point(1, [[0, 3, gl.FLOAT, false, 20, 0], [1, 2, gl.FLOAT, false, 20, 12]]); point(2, [[0, 3, gl.FLOAT, false, 28, 0], [4, 4, gl.FLOAT, false, 28, 12]]); gl.bindVertexArray(null);

  const TO = [-.42, .80, .43], tl = Math.hypot(...TO), to = TO.map(v => v / tl), sunView = (() => {       // the sun looks at the deck from the upper left
    const f = to, r = [f[2], 0, -f[0]], l = Math.hypot(...r), R = r.map(v => v / l), up = [f[1] * R[2] - f[2] * R[1], f[2] * R[0] - f[0] * R[2], f[0] * R[1] - f[1] * R[0]], e = [.5 + f[0] * 12, .8 + f[1] * 12, -.6 + f[2] * 12], d = v => -(v[0] * e[0] + v[1] * e[1] + v[2] * e[2]), w = 6.2;
    return mul([1 / w, 0, 0, 0, 0, 1 / w, 0, 0, 0, 0, -1 / 11, 0, 0, 0, -13 / 11, 1], [R[0], up[0], f[0], 0, R[1], up[1], f[1], 0, R[2], up[2], f[2], 0, d(R), d(up), d(f), 1]); })();

  // ---- what happens when. Everything follows from the clock, so a slow phone shows the same story with fewer pictures.
  const t0 = performance.now(); let plan = null, over = false, raf = 0, now = 0, dust = [], coins = [], landed = false, flaps = [-9, -9], mouth = [null, null];
  const idle = t => t * .55 + 3;                                              // how far the belt has come, in things
  function deal(prizes, onDrop) {
    now = (performance.now() - t0) / 1000;
    const wait = Math.max(.1, LAND + .5 - now), runs = [1.3, 2, 1.8, 1.8, 2.7], skip = [4, 7, 6, 6, 9], list = [COINS, ...prizes]; let t = now + wait, from = idle(t), at = Math.ceil(from);
    plan = { start: t, picks: list.map((what, i) => { at += skip[i]; const p = { what, at, from, t, run: runs[i], onDrop, told: false }; from = at; t += runs[i] + 1.15; return p; }) }; plan.end = t + .9;
  }
  /** Where the belt is, and the wrist of the arm: turn around its foot (0 = over the belt, 1 = over the crate) and height. */
  function story(t) {
    if (!plan || t < plan.start) return { belt: idle(t), turn: 0, y: 1.95 + Math.sin(t * 1.3) * .03 };
    const k = plan.picks.findLastIndex(p => t >= p.t), p = plan.picks[k], v = t - p.t, belt = mix(p.from, p.at, rest(clamp(v / p.run))), s = v - p.run, b = info.block[p.what], low = LIES(b) + HOLD(b), e = (a, b_) => soft(clamp((s - a) / (b_ - a)));
    if (s < 0) return { belt, turn: k ? 1 - soft(clamp(v / .55)) : 0, y: 1.95 };
    if (s < .28) return { belt, turn: 0, y: mix(1.95, low, e(0, .24)) };
    if (s < 1.02) return { belt, turn: e(.42, .9), y: mix(low, 2.02, e(.28, .56)) - .1 * e(.88, 1.02), hold: p.what };
    return { belt, turn: k === plan.picks.length - 1 ? 1 - e(1.3, 1.9) : 1, y: 1.92 + .05 * e(1.02, 1.2) };
  }
  const gone = (i, t) => plan?.picks.some(p => p.at === i && t >= p.t + p.run + .26), on = i => plan?.picks.find(p => p.at === i)?.what ?? Math.floor(luck(i) * THINGS);
  const many = i => i >= COINS ? 3 : [3, 3, 3, 3, 3, 3, 2, 2, 3, 3, 3, 1, 1, 3, 3, 1, 2, 1, 1, 2, 2][i];      // layers of a stack, as the game draws them

  /** A stack lying on something: `base` is where the game puts its middle. */
  const stack = (out, what, base, angle, n) => { let m = base; const b = info.block[what]; for (let i = 0; i < n; i++) { out.push([`item${what}`, b ? chain(m, ry(angle), move(luck(what + i * 7) * .0625 * i, 0, luck(what * 3 + i) * .0625 * i), size(.5)) : chain(m, ry(angle), move(0, -.09375, 0), rx(PI / 2), size(.5))]); m = b ? mul(m, move(0, .015625, 0)) : chain(m, ry(PI / 18), move(0, .0625, 0)); } };

  function frame() {
    raf = requestAnimationFrame(frame); now = (performance.now() - t0) / 1000;
    const t = over && plan ? plan.end + 9 + now % 60 : now, dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr); if (!w || !h) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const st = story(t), go = st.belt * GAP, a = PI / 2 * st.turn, wrist = [ARM[0] + Math.sin(a), st.y, ARM[1] + Math.cos(a)], j = reach(...wrist), P = [], put = (name, m) => P.push([name, m]);

    // things on the belt
    for (let i = Math.ceil(st.belt - 3.2); i <= Math.floor(st.belt + 3.2); i++) { const x = .5 + go - i * GAP; if (x > -2.62 && x < 3.62 && !gone(i, t)) stack(P, on(i), move(x, .9375, .5), on(i) === plan?.picks.find(p => p.at === i)?.what ? 0 : luck(i + 40) * 6.28, many(on(i))); }
    [[-2.35, 0], [3.35, 1]].forEach(([x, k]) => { const c = Math.floor((.5 + go - x) / GAP); if (mouth[k] !== null && c !== mouth[k]) flaps[k] = t; mouth[k] = c; });
    [[-3, -PI / 2, 1], [3, PI / 2, -1]].forEach(([x, face, sign], k) => { const f = sign * Math.exp(-1.05 * Math.max(0, t - flaps[k])), base = chain(move(x + .5, 1.5, .5), ry(face), move(-.5 + .0046875, -.5, -.5 - .5));
      for (let s = 0; s < 4; s++) { const q = Math.sin((1 - Math.abs(f)) * PI * (s === 3 ? 1.5 : s + 1)) * PI / 6 * f * (f < 0 ? .5 : 1); put('flap', chain(base, move(-.190625 * s, .625, .59375), rx(q), move(0, -.625, -.59375))); } });

    // the arm
    const foot = chain(move(ARM[0], .75, ARM[1]), ry(j.yaw)), low = chain(foot, move(0, .125, 0), rx(j.a)), up = chain(low, move(0, 0, -L1), rx(j.b)), head = chain(up, move(0, 0, -L2), rx(j.c)), b = info.block[st.hold], open = st.hold === undefined ? .0625 : b ? .1875 : .078125;
    put('still', move(0, 0, 0)); put('armBase', foot); put('armLow', low); put('armUp', up); put('claw', head); put('gripLow', chain(head, move(0, -open, -.375))); put('gripUp', chain(head, move(0, open, -.375))); put('armCog', chain(move(ARM[0], .5, ARM[1]), ry(t * 2.2)));
    if (st.hold !== undefined) put(`item${st.hold}`, chain(head, rx(PI / 2), move(0, -HOLD(b), 0), size(b ? .5 : .625)));
    const spin = go * 2; put('cog', chain(move(-2.5, .5, 1.5), rz(-spin))); put('cog', chain(move(-1.5, .5, 1.5), rz(spin + PI / 8))); for (const x of [-2.5, 3.5]) put('shaft', chain(move(x, .5, .5), rz(-spin)));

    // the crate on its parachute
    const fall = clamp(t / LAND), y = 6.5 * (1 - fall) * (1 - fall * .2), sway = Math.sin(t * 2.3) * .09 * (1 - fall), down = t - LAND, hit = plan ? plan.picks.map(p => t - p.t - p.run - 1.3).find(v => v > 0 && v < .2) : undefined;
    const squash = down > 0 && down < .26 ? 1 - .1 * Math.sin(down / .26 * PI) : hit ? 1 - .03 * Math.sin(hit / .2 * PI) : 1;
    put(plan && t > plan.start - .2 ? 'crateOpen' : 'crate', chain(move(CRATE[0] + sway * 1.5, y, CRATE[2]), rz(sway), size(1, squash, 1), move(0, .5, 0)));
    if (down < 1.2) put('chute', chain(move(CRATE[0] + sway * 1.5 + Math.max(0, down) * 1.3, y + 2.5 - clamp(down / .9) * 2.2, CRATE[2] - Math.max(0, down) * 1.6), rz(sway - Math.max(0, down) * .4), size(1 - clamp((down - .5) / .7))));
    plan?.picks.forEach((p, i) => { const v = t - p.t - p.run - 1.02, bl = info.block[p.what]; if (v >= 0 && v < .3) put(`item${p.what}`, chain(move(CRATE[0], st.y * 0 + 1.92 - HOLD(bl) - 7 * v * v, CRATE[2]), bl ? ry(v * 2) : chain(ry(-a), rx(PI / 2 + v * 2)), size(bl ? .5 : .625)));
      if (!p.told && v >= .3) { p.told = true; p.onDrop(i); if (i === 0 && !over) coins = [...Array(9)].map((_, k) => ({ t, k, a: luck(k + 50) * 6.28, v: 2.9 + luck(k + 80) * 1.3, r: .12 + luck(k + 99) * .3 })); } });
    coins = coins.filter(c => t - c.t < 1.5); for (const c of coins) { const v = t - c.t, yy = .9 + c.v * v - 4.2 * v * v; if (yy > .6) put(`item${c.k % 3 ? COINS + 2 : COINS + 1 - c.k % 2}`, chain(move(CRATE[0] + Math.cos(c.a) * c.r * v, yy, CRATE[2] + Math.sin(c.a) * c.r * v), ry(c.a + v * 6), rx(v * 9), size(.34))); }

    // ---- first what the sun sees, then the picture
    const all = m => { for (const [name, mat] of P) { const [from, n] = info.parts[name]; gl.uniformMatrix4fv(m, false, mat); gl.drawElements(gl.TRIANGLES, n * 6, gl.UNSIGNED_SHORT, from * 12); } };
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tAtlas); gl.bindVertexArray(vao[0]);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, 2048, 2048); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(dark); gl.uniformMatrix4fv(u.dSun, false, sunView); all(u.dM);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const asp = w / h, f = 1 / Math.tan(.3), wide = asp > 1.9 ? 3.55 : asp > 1.25 ? 2.9 : 2.05, d = wide * f / asp + 1, near = 1, far = 60, n = 1 / (near - far);
    const view = chain([f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * n, -1, 0, 0, 2 * far * near * n, 0], move(0, 0, -d), rx(.5), ry(.1), move(asp > 1.25 ? -.62 : -.95, asp > 1.9 ? -.98 : -1.12, .1)), right = [view[0], view[4], view[8]], rl = Math.hypot(...right), R = right.map(v => v / rl);
    gl.useProgram(main); gl.uniformMatrix4fv(u.view, false, view); gl.uniformMatrix4fv(u.sun, false, sunView); gl.uniform3fv(u.to, to); gl.uniform1i(u.shade, 1); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tShade); gl.activeTexture(gl.TEXTURE0); all(u.m);
    gl.bindVertexArray(vao[1]); gl.bindBuffer(gl.ARRAY_BUFFER, vbo[1]); const T = 13 / 16 * 1024, X0 = -2.94, X1 = 3.94; gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([X0 * 1024, T, 960, 1 / 16, go - X0, X1 * 1024, T, 960, 1 / 16, go - X1, X1 * 1024, T, 64, 15 / 16, go - X1, X0 * 1024, T, 64, 15 / 16, go - X0]), gl.DYNAMIC_DRAW);
    gl.vertexAttrib3f(2, 0, 1, 0); gl.vertexAttrib1f(3, .96); gl.bindTexture(gl.TEXTURE_2D, tBelt); gl.uniformMatrix4fv(u.m, false, move(0, 0, 0)); gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0);

    if (down > 0 && !landed) { landed = true; if (!over) dust = [...Array(26)].map((_, k) => ({ t, a: k / 26 * 6.28 + luck(k), v: .9 + luck(k + 9) * .9, s: .03 + luck(k + 20) * .045 })); }
    dust = dust.filter(p => t - p.t < .8); if (dust.length) { const V = []; for (const p of dust) { const v = t - p.t, e = 1 - Math.pow(1 - v / .8, 2), x = CRATE[0] + Math.cos(p.a) * (.5 + p.v * e * .7), z = CRATE[2] + Math.sin(p.a) * (.5 + p.v * e * .5), yy = .06 + e * .22, s = p.s * (1 + e * .5); for (const [q, r] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) V.push(x + R[0] * s * q, yy + s * r, z + R[2] * s * q, .93, .86, .76, .8 * (1 - v / .8)); }
      gl.useProgram(puff); gl.uniformMatrix4fv(u.pView, false, view); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(vao[2]); gl.bindBuffer(gl.ARRAY_BUFFER, vbo[2]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(V), gl.DYNAMIC_DRAW); gl.drawElements(gl.TRIANGLES, dust.length * 6, gl.UNSIGNED_SHORT, 0); gl.depthMask(true); }
    gl.bindVertexArray(null);
  }
  raf = requestAnimationFrame(frame);
  return { deal, finish() { over = true; plan?.picks.forEach((p, i) => { if (!p.told) { p.told = true; p.onDrop(i); } }); }, stop() { cancelAnimationFrame(raf); gl.getExtension('WEBGL_lose_context')?.loseContext(); } };
}
