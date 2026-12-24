/** The exact name first, then a name that starts like it, then one that contains it. */
export function find(list, q) {
  q = q.trim().toLowerCase(); if (!q) return null; const n = p => p.name.toLowerCase();
  return list.find(p => n(p) === q) || list.find(p => n(p).startsWith(q)) || (q.length > 2 && list.find(p => n(p).includes(q))) || null;
}

export function passport(name, place) {
  const end = place ? '<NO<' + place : '<<<<', s = 'P<AERO<<' + name.toUpperCase().replace(/[^A-Z0-9]/g, '<');
  return s.slice(0, 36 - end.length).padEnd(36 - end.length, '<') + end;
}
