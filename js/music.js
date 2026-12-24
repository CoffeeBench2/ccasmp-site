// The song under the strip: "Groovin'" by Peyruis, CC BY 3.0, https://soundcloud.com/peyruis. The file is the part around its drop.
const DROP = 6, FADE = 2.6;   // seconds: where the beat drops in the file, and how long the end takes to go quiet

/** Where in the file a strip begins, so that the beat drops when the pen starts on the days (or, without days, when the paper starts moving). */
export function from(l) {
  const trace = l.items.find(i => i.kind === 'trace'); if (!trace) return DROP - 1.6;
  let a = 0, b = l.land; for (let i = 0; i < 30; i++) { const c = (a + b) / 2; if (l.pos(c) < trace.top) a = c; else b = c; } return Math.max(0, DROP - b);
}

const file = typeof document !== 'undefined' && fetch('audio/groovin-peyruis.mp3').then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }); if (file) file.catch(() => {});
let song;
/** The song cut to a strip's length. */
export async function tune(l) {
  song ??= file.then(b => new OfflineAudioContext(2, 1, 44100).decodeAudioData(b)); const all = await song, rate = all.sampleRate, size = Math.ceil(l.length * rate), out = new AudioBuffer({ numberOfChannels: 2, length: size, sampleRate: rate }), at = Math.round(from(l) * rate);
  for (const e of [0, 1]) { const d = out.getChannelData(e); d.set(all.getChannelData(Math.min(e, all.numberOfChannels - 1)).subarray(at, at + size)); for (let i = 0; i < size; i++) d[i] *= .8 * Math.min(1, i / (rate * .25), ((size - i) / (rate * FADE)) ** 1.5); }
  return out;
}
