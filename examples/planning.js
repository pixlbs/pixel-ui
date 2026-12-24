// Example: a two-week team planning you can drag. Made-up data, nothing is stored.
const $ = (id) => document.getElementById(id);
const DAYS = ['Mon 11', 'Tue 12', 'Wed 13', 'Thu 14', 'Fri 15', 'Mon 18', 'Tue 19', 'Wed 20', 'Thu 21', 'Fri 22'];
const people = [
  { name: 'Not planned yet', role: 'Drag to a person' },
  { name: 'Lotte Claes', role: 'Engineer' },
  { name: 'Karim Haddad', role: 'Engineer', leave: [7, 3] },
  { name: 'Noor Peeters', role: 'Designer' },
  { name: 'Tom Willems', role: 'Consultant', leave: [0, 1] },
];
// who = index in people, day = first day, hours = per day
const job = (name, client, who, day, length, hours, sure = true) => ({ name, client, who, day, length, hours, sure });
const jobs = [
  job('Portal login', 'Harbour Group', 1, 0, 4, 8), job('Stock sync', 'Vos Print', 1, 3, 3, 8), job('Search page', 'Atelier Maes', 1, 7, 3, 4, false),
  job('Server move', 'Northgate', 2, 0, 5, 8), job('Support', 'Internal', 2, 5, 2, 4),
  job('Checkout design', 'Harbour Group', 3, 1, 4, 8), job('Icon set', 'Internal', 3, 5, 5, 4),
  job('Security review', 'Kestrel', 4, 2, 3, 8), job('Workshop', 'Northgate', 4, 6, 1, 8),
  job('Invoice export', 'Vos Print', 0, 5, 3, 4), job('Data check', 'Kestrel', 0, 1, 2, 8, false),
];
let selected = jobs[1];
const covers = (j, d) => d >= j.day && d < j.day + j.length;
const away = (w, d) => { const l = people[w].leave; return !!l && d >= l[0] && d < l[0] + l[1]; };
const load = (w, d) => jobs.filter((j) => j.who === w && covers(j, d)).reduce((s, j) => s + j.hours, 0);
const tooMuch = (w, d) => w > 0 && (load(w, d) > 8 || (away(w, d) && load(w, d) > 0));
const busy = (j) => DAYS.some((_, d) => covers(j, d) && tooMuch(j.who, d));

function render(focus) {
  $('board').innerHTML = `<div class="line head"><span></span><div class="days">${DAYS.map((d) => `<span>${d}</span>`).join('')}</div></div>`
    + people.map((p, w) => {
      const lanes = []; // last used day per lane
      const blocks = jobs.filter((j) => j.who === w).sort((a, b) => a.day - b.day).map((j) => {
        let lane = lanes.findIndex((end) => end <= j.day);
        if (lane < 0) lane = lanes.length;
        lanes[lane] = j.day + j.length;
        return `<button type="button" class="job${j.sure ? '' : ' option'}${busy(j) ? ' busy' : ''}" data-j="${jobs.indexOf(j)}" aria-pressed="${j === selected}" style="grid-area: ${lane + 1} / ${j.day + 1} / auto / span ${j.length}"><span>${j.name}</span>${j.length > 1 ? ` <small>${j.hours}h</small>` : ''}<span class="sr-only"> a day, ${p.name}, from ${DAYS[j.day]}, ${j.length} ${j.length === 1 ? 'day' : 'days'}</span></button>`;
      }).join('');
      // Leave shares the first row when nothing is planned on those days
      const clash = p.leave && jobs.some((j) => j.who === w && j.day < p.leave[0] + p.leave[1] && j.day + j.length > p.leave[0]);
      const over = DAYS.filter((_, d) => tooMuch(w, d)).length;
      const free = DAYS.reduce((s, _, d) => s + (away(w, d) ? 0 : Math.max(0, 8 - load(w, d))), 0);
      const note = w === 0 ? p.role : over ? `<span class="ui-state" data-state="problem">Too much on ${over} ${over === 1 ? 'day' : 'days'}</span>` : `${p.role}, ${free}h free`;
      const leave = p.leave ? `<span class="leave" style="grid-area: ${clash ? lanes.length + 1 : 1} / ${p.leave[0] + 1} / auto / span ${p.leave[1]}">Leave</span>` : '';
      return `<div class="line"><div class="who"><b>${p.name}</b><small>${note}</small></div><div class="days" data-w="${w}">${blocks}${leave}</div></div>`;
    }).join('');
  const over = people.filter((_, w) => DAYS.some((_, d) => tooMuch(w, d))).length, open = jobs.filter((j) => !j.who).length;
  $('overall').dataset.state = over ? 'problem' : open ? 'now' : 'done';
  $('overall').textContent = over ? `${over} ${over === 1 ? 'person has' : 'people have'} too much work` : open ? `${open} still to plan` : 'Everything fits';
  const j = selected;
  $('panel').innerHTML = `<div><b>${j.name}</b><br><small>${j.client}, ${j.length * j.hours}h in total</small></div>
    <label class="ui-row">Person <select id="who">${people.map((p, w) => `<option value="${w}"${w === j.who ? ' selected' : ''}>${p.name}</option>`).join('')}</select></label>
    <label class="ui-row">From <select id="day">${DAYS.slice(0, 11 - j.length).map((d, i) => `<option value="${i}"${i === j.day ? ' selected' : ''}>${d}</option>`).join('')}</select></label>
    <div class="ui-row"><span id="ld">Days</span><div class="ui-stepper"><button type="button" data-step="-1" aria-label="Fewer days">−</button><input type="number" id="length" min="1" max="${10 - j.day}" value="${j.length}" aria-labelledby="ld"><button type="button" data-step="1" aria-label="More days">+</button></div></div>
    <fieldset class="ui-segment" aria-label="Hours a day">${[4, 8].map((h) => `<label><input type="radio" name="hours" value="${h}" ${h === j.hours ? 'checked' : ''}> ${h}h a day</label>`).join('')}</fieldset>
    <label class="ui-check"><input type="checkbox" role="switch" id="sure" ${j.sure ? 'checked' : ''}> Confirmed</label>`;
  if (focus) $('board').querySelector(`[data-j="${jobs.indexOf(j)}"]`)?.focus({ preventScroll: true });
}
const clamp = (n, max) => Math.max(0, Math.min(max, n));

$('panel').addEventListener('change', (e) => {
  if (e.target.id === 'who') selected.who = Number(e.target.value);
  if (e.target.id === 'day') selected.day = Number(e.target.value);
  if (e.target.id === 'length') selected.length = Math.max(1, clamp(Math.round(Number(e.target.value)), 10 - selected.day));
  if (e.target.name === 'hours') selected.hours = Number(e.target.value);
  if (e.target.id === 'sure') selected.sure = e.target.checked;
  const key = document.activeElement?.id || document.activeElement?.ariaLabel;
  render();
  [...$('panel').querySelectorAll('button, input, select')].find((n) => key && (n.id === key || n.ariaLabel === key))?.focus();
});
$('board').addEventListener('keydown', (e) => {
  const b = e.target.closest('[data-j]'), [dw, dd] = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[e.key] ?? [];
  if (!b || dw === undefined) return;
  e.preventDefault();
  selected = jobs[b.dataset.j];
  selected.who = clamp(selected.who + dw, people.length - 1);
  selected.day = clamp(selected.day + dd, 10 - selected.length);
  render(true);
});
$('board').addEventListener('click', (e) => { const b = e.target.closest('[data-j]'); if (b) { selected = jobs[b.dataset.j]; render(true); } });
$('board').addEventListener('pointerdown', (e) => {
  const b = e.target.closest('[data-j]');
  if (!b || e.button) return;
  const j = jobs[b.dataset.j], sx = e.clientX, sy = e.clientY, width = b.closest('.days').clientWidth / 10;
  const from = { who: j.who, day: j.day };
  let row = null, moved = false;
  const move = (ev) => {
    const dx = ev.clientX - sx, dy = ev.clientY - sy;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    moved = true;
    b.classList.add('drag');
    b.style.transform = `translate(${dx}px, ${dy}px)`;
    const hit = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.line')?.querySelector('[data-w]') ?? null;
    if (hit !== row) { row?.classList.remove('over'); hit?.classList.add('over'); row = hit; }
  };
  const end = (ev) => {
    removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
    if (!moved) return;
    if (ev.type === 'pointerup' && row) {
      j.who = Number(row.dataset.w);
      j.day = clamp(from.day + Math.round((ev.clientX - sx) / width), 10 - j.length);
      selected = j;
      if (j.who !== from.who) ui.toast(`${j.name} moved to ${people[j.who].name}`, { action: 'Undo', onAction: () => { Object.assign(j, from); render(); } });
    }
    render(true);
  };
  addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
});
render();
