// Draws a ship built from the game's own block models (made by site-render/web.py). Plain WebGL: one mesh, one texture.
import { mul, turn, look } from './mat.js?v=7ed704fde8';

const VERT = `
attribute vec3 p; attribute vec2 t; attribute vec3 n; attribute float s, g;
uniform mat4 view, model, part[8]; varying vec2 uv; varying vec3 lit;
void main() {
  mat4 m = model * part[int(g + .5)]; vec3 N = normalize(mat3(m) * n);
  float up = N.y * .5 + .5, sun = max(dot(N, normalize(vec3(-.72, .5, .48))), 0.);
  lit = (mix(vec3(.74, .58, .52), vec3(1.0, .92, .92), up) + sun * vec3(.66, .48, .26)) * s;   // sky above, forest below, a low sun on the left
  uv = t; gl_Position = view * m * vec4(p / 256., 1.);
}`, FRAG = `
precision mediump float; uniform sampler2D tex; varying vec2 uv; varying vec3 lit;
void main() { vec4 c = texture2D(tex, uv); if (c.a < .4) discard; gl_FragColor = vec4(c.rgb * lit, 1.); }`;

/** Loads `url`.json, .bin.gz and .webp and returns draw({ yaw, pitch, roll, spin }), angles in radians. Throws where WebGL is missing. */
export async function ship3d(canvas, url) {
  const ok = r => { if (!r.ok) throw new Error(r.url + ' ' + r.status); return r; };
  const gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true }); if (!gl) throw new Error('no WebGL');
  const img = new Image(); img.src = url + '.webp';
  const [info, bin] = await Promise.all([fetch(url + '.json').then(ok).then(r => r.json()), fetch(url + '.bin.gz').then(ok).then(r => new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), img.decode()]);

  const prog = gl.createProgram();
  for (const [kind, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(kind); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); }
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'shader');
  gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, bin, gl.STATIC_DRAW);
  for (const [name, size, type, norm, at] of [['p', 3, gl.SHORT, false, 0], ['t', 2, gl.UNSIGNED_SHORT, true, 6], ['n', 3, gl.BYTE, true, 10], ['s', 1, gl.UNSIGNED_BYTE, true, 13], ['g', 1, gl.UNSIGNED_BYTE, false, 14]]) {
    const a = gl.getAttribLocation(prog, name); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, size, type, norm, 16, at);
  }
  const faces = bin.byteLength / 64, corners = new Uint16Array(faces * 6);     // four corners a face, two triangles
  for (let i = 0; i < faces; i++) corners.set([0, 1, 2, 0, 2, 3].map(k => i * 4 + k), i * 6);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, corners, gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0);
  const u = n => gl.getUniformLocation(prog, n), uView = u('view'), uModel = u('model'), uPart = u('part'), parts = new Float32Array(16 * 8);
  const reach = Math.hypot(...info.size) * .41;                                // the corners of its box are air

  return ({ yaw = 0, pitch = 0, roll = 0, spin = 0 }) => {
    const dpr = Math.min(2, devicePixelRatio || 1), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    parts.set(turn([0, 1, 0], 0)); info.parts.slice(0, 7).forEach((p, i) => parts.set(turn(p.axis, spin, p.at), 16 * (i + 1)));
    gl.uniformMatrix4fv(uView, false, look(reach, w / h)); gl.uniformMatrix4fv(uPart, false, parts);
    gl.uniformMatrix4fv(uModel, false, mul(turn([0, 0, 1], roll), mul(turn([1, 0, 0], pitch), turn([0, 1, 0], yaw))));
    gl.drawElements(gl.TRIANGLES, corners.length, gl.UNSIGNED_SHORT, 0);
  };
}
