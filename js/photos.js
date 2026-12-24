// Which photos the gallery shows. The list comes from the server: a photo in it was picked by staff.
const text = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) : '', side = v => Number.isInteger(v) && v > 0 && v <= 4000 ? v : 0;

/** `own` is the list that ships with the site (pictures in img/), the rest have a gist each. Newest first. */
export function clean(list, own = false) {
  return (list && Array.isArray(list.photos) ? list.photos : []).filter(p => p && side(p.w) && side(p.h) && /^\d{4}-\d\d-\d\d$/.test(p.d) && (own ? /^img\/[\w-]+\.webp$/.test(p.file) : /^[0-9a-f]{20,40}$/.test(p.g) && Number.isInteger(p.id))).map(p => ({
    key: own ? p.file.slice(4, -5) : 'p' + p.id, gist: own ? null : p.g, file: own ? p.file : null, w: p.w, h: p.h, caption: text(p.c, 160) || 'A photo from the server', by: typeof p.n === 'string' && /^\w{3,16}$/.test(p.n) ? p.n : null, day: p.d }));
}
/** The gist holds the picture as text. Anything that isn't plain base64 is refused. */
export const picture = t => /^[A-Za-z0-9+/]+={0,2}$/.test(t.trim()) ? 'data:image/jpeg;base64,' + t.trim() : null;
export const step = (i, by, n) => (i + by + n) % n;
