// The New Year gift: 100 spurs and four random things for everyone, once per Discord account (gift.ccasmp.com draws and remembers).
// Comes up by itself once per browser, after that a small button stays until the gift is open or the days are over.
import { el } from './feed.js?v=dbaa5f863a';
import { PRIZES, TIERS, SPURS } from './prizes.js?v=dbaa5f863a';

const DESK = 'https://gift.ccasmp.com/open', APP = '1517632316690661448', UNTIL = Date.UTC(2027, 0, 16);
const LOCAL = typeof location !== 'undefined' && location.hostname === 'localhost', TRY = LOCAL && new URLSearchParams(location.search).get('gift');
const store = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch { return null; } };
const COIN = PRIZES.length;

const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
/** Off to Discord. The secret half of the login stays in this tab. */
async function login() {
  const proof = b64(crypto.getRandomValues(new Uint8Array(48))), state = b64(crypto.getRandomValues(new Uint8Array(18)));
  sessionStorage.setItem('gift', JSON.stringify({ proof, state }));
  const challenge = b64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(proof)));
  location.href = 'https://discord.com/oauth2/authorize?' + new URLSearchParams({ client_id: APP, response_type: 'code', redirect_uri: 'https://ccasmp.com/', scope: 'identify', state, code_challenge: challenge, code_challenge_method: 'S256' });
}
/** What Discord sent back with, if this page was opened by it. Cleans the address. */
export function returned(search, kept) {
  const q = new URLSearchParams(search), state = q.get('state'); if (!state || !kept) return null;
  if (state !== kept.state) return null;
  return q.get('code') ? { code: q.get('code'), verifier: kept.proof } : { no: true };
}
export const valid = p => Array.isArray(p) && p.length === 4 && p.every(i => Number.isInteger(i) && PRIZES[i]);

const SAY = {
  login: ['That login didn\'t work', 'Discord didn\'t accept it. Please try again.', true], no: ['No problem', 'You didn\'t log in, so the crate is still shut. It waits for you until 15 January.', true],
  young: ['Your Discord account is too new', 'It has to be at least two weeks old, so nobody makes ten accounts for ten crates. Come back before 15 January.', false],
  over: ['The gift is over', 'The last crates went out on 15 January. Happy New Year anyway!', false], down: ['We can\'t reach the crate', 'Something on our side or Discord\'s isn\'t answering. Your gift isn\'t lost, try again in a few minutes.', true],
};

function picture(i) { const p = el('span', null, 'thing'); p.style.setProperty('--x', i % 8); p.style.setProperty('--y', Math.floor(i / 8)); return p; }

let box, scene, stage;
function build() {
  box = el('dialog', null, 'gift'); box.setAttribute('aria-labelledby', 'gift-h');
  box.innerHTML = '<div class="sky"><canvas aria-hidden="true"></canvas><button type="button" class="shut" aria-label="Close">\u00d7</button></div><div class="note"><div class="talk"><h2 id="gift-h" tabindex="-1"></h2><p class="text"></p><div class="do"></div></div><ol class="got" hidden></ol></div>';
  box.querySelector('.shut').addEventListener('click', () => box.close());
  box.addEventListener('click', e => { if (e.target === box) box.close(); });
  box.addEventListener('close', () => { scene?.stop(); scene = null; box.remove(); box = null; tag(); });
  document.body.append(box);
}
const $ = s => box.querySelector(s);
function talk(title, text, ...act) { $('h2').textContent = title; $('.text').replaceChildren(...[].concat(text)); $('.do').replaceChildren(...act); }
const button = (text, run, cls) => { const b = el('button', text, cls); b.type = 'button'; b.addEventListener('click', run); return b; };
const link = (text, href, cls) => { const a = el('a', text, cls); a.href = href; return a; };

function chances() {
  const d = el('details'), list = el('dl'); d.append(el('summary', 'What can be in it?'), list);
  TIERS.forEach(([name, pct], t) => { const dt = el('dt', name); dt.append(el('small', pct + '%')); list.append(dt, el('dd', PRIZES.filter(p => p[3] === t).map(p => `${p[1]} ${p[2]}`).join(', '))); });
  return d;
}
const ask = () => talk('We have a gift for you', `A New Year crate for everyone who plays here: ${SPURS} spurs and four random things from our supply crates.`,
  button('Log in with Discord to open it', TRY ? () => open(TRY === 'try' ? [6, 3, 17, 13] : TRY.split(',').map(Number), false) : login), el('small', 'One crate per Discord account, until 15 January. We only ask Discord for your account number.'), chances());

async function show() {
  if (box) return; build(); box.showModal(); store('gift-seen', '1'); tag();
  const mine = (() => { try { return JSON.parse(store('gift-mine')); } catch { return null; } })();
  valid(mine) ? open(mine, true) : ask();
  try { const { gift3d } = await import('./gift3d.js?v=dbaa5f863a'); const c = $('canvas'); if (c) { const s = await gift3d(c); if (!box) return s.stop(); scene = s; if (stage) stage(); } }
  catch { box?.classList.add('still'); scene = null; if (stage) stage(); stage = null; }
}

/** Opens the crate: the machine deals five things, each one lands on the list. */
function open(prizes, again) {
  const list = $('.got'), all = [[COIN, SPURS, 'Spurs', 'Everyone gets these'], ...prizes.map(i => [i, PRIZES[i][1], PRIZES[i][2], TIERS[PRIZES[i][3]][0]])]; store('gift-mine', JSON.stringify(prizes));
  list.replaceChildren(...all.map(() => el('li'))); list.hidden = false; box.classList.add('deal');
  const land = i => { const [pic, n, name, tier] = all[i], li = list.children[i]; if (li.childElementCount) return; li.append(picture(pic), el('strong', `${n} ${name}`), el('span', tier, 'tier')); li.classList.add('in'); if (i && PRIZES[prizes[i - 1]][3] === 3) li.classList.add('king'); if (i === 4) setTimeout(done, again ? 0 : 500); };
  const done = () => { if (!box) return; stage = null; box.classList.remove('deal'); box.classList.add('end');
    const code = t => el('code', t), how = el('p', null, 'how'); how.append('Is your Discord not linked to your player yet? Type ', code('/discord link'), ' in game, then send the code with ', code('/link'), ' in our Discord. Your crate waits until 31 January.');
    talk(again ? 'This was in your crate' : 'Happy New Year!', 'It goes to your /mail on the survival server, in a few minutes. You need one hour of playtime there.', how, link('Open our Discord', 'https://discord.gg/AnFUh5vTz6', 'btn'), link('New here? How to join', 'join.html')); $('h2').focus({ preventScroll: true }); };
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (again || still) { all.forEach((_, i) => land(i)); return; }
  talk('Let\'s see what you got', 'The arm takes five things off the belt. They are all yours.', button('Skip to the end', () => scene ? scene.finish() : all.forEach((_, i) => land(i)), 'plain'));
  stage = () => { stage = null; scene ? scene.deal(prizes, land) : all.forEach((_, i) => setTimeout(() => land(i), 500 * i)); };
  if (scene || box.classList.contains('still')) stage();
}

async function redeem(back) {
  await show(); if (!box) return;
  const fail = k => { const [t, x, more] = SAY[k]; talk(t, x, ...(more ? [button('Log in with Discord', login)] : [])); };
  if (back.no) return fail('no');
  talk('One moment', 'We are finding your crate.');
  try {
    const r = await fetch(DESK, { method: 'POST', body: JSON.stringify(back) }), a = await r.json(); if (!box) return;
    if (valid(a.prizes)) return open(a.prizes, a.again === true);
    fail(SAY[a.error] ? a.error : 'down');
  } catch { if (box) fail('down'); }
}

/** The little button in the corner, for everyone who closed the crate without opening it. */
function tag() {
  document.querySelector('.gift-tag')?.remove(); if (box || store('gift-mine') || Date.now() >= UNTIL) return;
  const b = button('', show, 'gift-tag'); b.append(picture(9), 'Your gift'); document.body.append(b);
}

if (typeof document !== 'undefined') {
  let kept = null; try { kept = JSON.parse(sessionStorage.getItem('gift')); } catch { /* no login under way */ }
  const back = returned(location.search, kept);
  if (back) { sessionStorage.removeItem('gift'); history.replaceState(null, '', location.pathname); redeem(back); }
  else if (TRY || (LOCAL ? false : Date.now() < UNTIL)) { if (!TRY && (store('gift-seen') || store('gift-mine'))) tag(); else setTimeout(show, TRY ? 0 : 1400); }
}
