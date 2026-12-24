// Example: book a desk on a floor plan. Made-up people, nothing is stored.
const $ = (id) => document.getElementById(id);
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const NAMES = ['Lotte Claes', 'Karim Haddad', 'Noor Peeters', 'Tom Willems', 'Emma Jacobs', 'Yusuf Demir', 'Sofie Maes', 'Jonas Wouters', 'Amira Benali', 'Bram De Smet', 'Hanne Goossens', 'Milan Novak', 'Eline Baert', 'Ruben Pauwels'];
// Four blocks of six desks and one row in the quiet area. Neighbours are the desks in the same block.
const desks = [];
const add = (x, y, up, block, extra) => desks.push({ n: desks.length + 1, x, y, up, block, ...extra });
[[60, 90], [330, 90], [60, 300], [330, 300]].forEach(([x, y], block) => {
  for (let row = 0; row < 2; row++) for (let i = 0; i < 3; i++) add(x + i * 72, y + row * 46, !row, block, { screens: (block + i) % 2 === 0, stand: block === 1 || (block === 2 && !row), quiet: false });
});
for (let i = 0; i < 4; i++) add(650 + (i % 2) * 110, 340 + Math.floor(i / 2) * 90, true, 4, { screens: i < 2, stand: i % 2 === 1, quiet: true });
// Who sits where, per day: a fixed shuffle, so it looks the same every time
const taken = DAYS.map((_, d) => {
  const map = new Map();
  NAMES.forEach((name, i) => { if ((i * 3 + d * 5) % 7 > 1) { let n = (i * 11 + d * 4) % desks.length; while (map.has(n + 1)) n = (n + 1) % desks.length; map.set(n + 1, name); } });
  return map;
});
const mine = [null, null, null, null, null];
let day = 1, chosen = null;
const freeAt = (d) => desks.filter((k) => !taken[d].has(k.n));
mine[0] = freeAt(0)[3].n;

function render() {
  const need = [...document.querySelectorAll('[data-need]:checked')].map((c) => c.dataset.need), q = $('find').value.trim().toLowerCase();
  const who = (k) => (mine[day] === k.n ? 'You' : taken[day].get(k.n));
  const dim = (k) => need.some((f) => !k[f]) || (q && !who(k)?.toLowerCase().includes(q));
  const active = document.activeElement?.dataset?.n;
  $('plan').innerHTML = `
    <rect class="wall" x="10" y="10" width="880" height="500" rx="4"/>
    <path class="window" d="M50 10h220M330 10h220M50 510h220M330 510h220"/>
    <rect class="room" x="630" y="12" width="258" height="130"/><path class="door" d="M660 142h44"/><text x="650" y="42">Meeting room Schelde</text><rect class="plant" x="690" y="66" width="130" height="44" rx="22"/>
    <rect class="room" x="630" y="160" width="258" height="100"/><path class="door" d="M660 260h44"/><text x="650" y="190">Kitchen</text>
    <path class="plant" d="M600 290v220" stroke-dasharray="4 5"/><text x="630" y="304">Quiet area</text>
    <path class="door" d="M10 230v56" /><text x="24" y="262">Entrance</text>
    ${desks.map((k) => {
      const name = who(k), cls = mine[day] === k.n ? 'mine' : name ? 'taken' : '';
      const cy = k.up ? k.y - 12 : k.y + 52;
      const label = name && name !== 'You' ? name.split(' ').map((w) => w[0]).slice(0, 2).join('') : k.n;
      return `<g class="desk ${cls}${chosen === k.n ? ' on' : ''}${dim(k) ? ' dim' : ''}" data-n="${k.n}" role="button" tabindex="0" aria-pressed="${chosen === k.n}" aria-label="${label === k.n ? '' : `${label}, `}Desk ${k.n}, ${name ? (name === 'You' ? 'yours' : `taken by ${name}`) : 'free'}">
        <circle cx="${k.x + 32}" cy="${cy}" r="8"/><rect x="${k.x}" y="${k.y}" width="64" height="40" rx="4"/><rect class="ring" x="${k.x - 5}" y="${k.y - 5}" width="74" height="50" rx="7"/><text x="${k.x + 32}" y="${k.y + 25}">${label}</text></g>`;
    }).join('')}`;
  if (active) $('plan').querySelector(`[data-n="${active}"]`)?.focus({ preventScroll: true });
  $('week').innerHTML = DAYS.map((d, i) => `<li data-state="${mine[i] ? 'done' : 'todo'}"${i === day ? ' aria-current="date"' : ''}><button type="button" data-d="${i}">${d}<b>${mine[i] ?? '–'}</b></button></li>`).join('');
  const matches = freeAt(day).filter((k) => !need.some((f) => !k[f]) && k.n !== mine[day]).length;
  $('free').textContent = `${matches} ${matches === 1 ? 'desk' : 'desks'} free on ${LONG[day]}${need.length ? ' with what you need' : ''}.`;
  drawCard(who);
}

function drawCard(who) {
  const k = desks.find((x) => x.n === (chosen ?? mine[day]));
  if (!k) { $('card').innerHTML = `<h3>No desk on ${LONG[day]}</h3><p>Choose a free desk on the plan.</p>`; return; }
  const name = who(k), has = [k.screens && 'Two screens', k.stand && 'Standing desk', k.quiet && 'Quiet area'].filter(Boolean).join(', ') || 'One screen';
  const near = desks.filter((x) => x.block === k.block && x !== k).map(who).filter((x) => x && x !== 'You');
  const state = name === 'You' ? ['done', 'Yours'] : name ? ['now', 'Taken'] : ['todo', 'Free'];
  $('card').innerHTML = `<header><h3>Desk ${k.n}</h3><span class="ui-state" data-state="${state[0]}">${state[1]}</span></header>
    <dl class="ui-facts">${name && name !== 'You' ? `<dt>Who</dt><dd>${name}</dd>` : ''}<dt>Has</dt><dd>${has}</dd><dt>Nearby</dt><dd>${near.join(', ') || 'Nobody yet'}</dd></dl>
    ${name === 'You' ? '<button type="button" data-do="cancel">Cancel booking</button>' : name ? '' : `<button type="button" class="ui-primary" data-do="book">${mine[day] ? `Move from desk ${mine[day]}` : `Book for ${LONG[day]}`}</button>`}`;
}

const choose = (e) => { const g = e.target.closest('[data-n]'); if (g) { chosen = Number(g.dataset.n); render(); } };
$('plan').addEventListener('click', choose);
$('plan').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(e); } });
$('week').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) { day = Number(b.dataset.d); chosen = null; render(); $('week').querySelector(`[data-d="${day}"]`).focus(); } });
$('card').addEventListener('click', (e) => {
  const action = e.target.closest('[data-do]')?.dataset.do;
  if (!action) return;
  const before = mine[day], d = day;
  mine[day] = action === 'book' ? chosen : null;
  render();
  ($('card').querySelector('button') ?? $('week').querySelector(`[data-d="${d}"]`)).focus();
  ui.toast(action === 'book' ? `Desk ${chosen} booked for ${LONG[day]}` : `Booking for ${LONG[day]} cancelled`, { action: 'Undo', onAction: () => { mine[d] = before; render(); } });
});
$('find').addEventListener('input', render);
document.querySelectorAll('[data-need]').forEach((c) => c.addEventListener('change', render));
render();
