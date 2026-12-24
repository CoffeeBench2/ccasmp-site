const pick = [...document.querySelectorAll('.pick button')];
function show(which) { for (const b of pick) { const on = b.dataset.for === which; b.setAttribute('aria-pressed', on); document.getElementById(b.dataset.for).hidden = !on; } }
for (const b of pick) b.addEventListener('click', () => { show(b.dataset.for); history.replaceState(null, '', b.dataset.for === 'offline' ? '#offline' : location.pathname); });
if (pick.length && location.hash === '#offline') show('offline');
