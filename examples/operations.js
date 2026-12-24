// Example: monitoring, with a runbook that fixes the incident. All data is made up.
const $ = (id) => document.getElementById(id);
const LIMIT = 400, START = 10 * 60 + 35, STEP = 5; // first point 10:35, one every 5 minutes
let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const time = (i) => { const m = START + i * STEP; return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
const ms = (n) => Math.round(n).toLocaleString('en-GB');

const services = [['Storefront', 180, [12], []], ['Payments API', 210, [33, 59], []], ['Search', 95, [], []], ['Customer portal', 240, [20, 21, 44], [45]], ['Invoicing', 160, [], []], ['Email', 130, [51], []]]
  .map(([name, base, slow, down]) => ({
    name, slow, down,
    uptime: 100 - down.length * 0.21 - slow.length * 0.02,
    points: Array.from({ length: 48 }, (_, i) => base * (0.88 + random() * 0.24)),
  }));
const payments = services[1];
[290, 520, 880, 1120, 1260, 1190].forEach((v, i) => { payments.points[42 + i] = v; });
const log = [['now', 'Payments are slow', '14:10, found by monitoring'], ['done', 'Version 3.8.2 live', '14:08, by Noor Peeters'], ['done', 'Backup finished', '04:12, 38 GB'], ['done', 'Certificates renewed', '02:00']];
let selected = payments, resolved = false;

const line = ui.chart($('chart'), { label: 'Response time', unit: 'ms', limit: LIMIT, points: [], ticks: (label) => label.endsWith(':00') });

function render() {
  const bad = payments.points.at(-1) > LIMIT;
  $('overall').dataset.state = resolved ? 'done' : 'problem';
  $('overall').textContent = resolved ? 'All services normal' : 'One service needs attention';
  $('incident').hidden = resolved;
  $('chart-title').textContent = selected.name;
  $('now').textContent = ms(selected.points.at(-1));
  line.update({ label: `Response time of ${selected.name}`, points: selected.points.map((v, i) => [time(i), Math.round(v)]) });
  $('services').innerHTML = services.map((s, n) => {
    const problem = s === payments && bad;
    const strip = Array.from({ length: 60 }, (_, d) => `<i class="${s.down.includes(d) ? 'down' : s.slow.includes(d) ? 'slow' : ''}"></i>`).join('');
    return `<li><button type="button" class="service" data-n="${n}" aria-pressed="${s === selected}">
      <span class="ui-state" data-state="${problem ? 'problem' : 'done'}">${s.name}</span>
      <span class="strip" role="img" aria-label="${s.down.length} days with downtime, ${s.slow.length} slow days">${strip}</span>
      <span>${s.uptime.toFixed(2)}%</span><span>${ms(s.points.at(-1))} ms</span></button></li>`;
  }).join('');
  $('rail').innerHTML = log.map(([st, title, sub]) => `<li data-state="${st}"><b>${title}</b><br><small>${sub}</small></li>`).join('');
}

$('services').addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (b) { selected = services[b.dataset.n]; render(); $('services').querySelector('[aria-pressed=true]').focus(); } });
// ---------- Runbook ----------
const RECOVERY = [900, 560, 330, 240, 215, 205];
let step = 0;
const watch = ui.timer({
  onTick: ({ left, total, value }) => {
    $('runbook').style.setProperty('--value', value);
    const n = Math.min(RECOVERY.length, Math.floor((1 - left / total) * RECOVERY.length) + 1);
    payments.points.splice(48, RECOVERY.length, ...RECOVERY.slice(0, n));
    if ($('watch-left')) { $('watch-left').textContent = ui.clock(left); $('watch-ms').textContent = `${ms(payments.points.at(-1))} ms`; }
  },
  onEnd: () => { step = 3; drawStep(); render(); },
});
const STEPS = [
  { title: 'Take the incident', go: 'I am on it', body: '<p style="max-inline-size: 36ch">The team sees that you are working on it. Support tells customers we know about it.</p>',
    run: () => { $('owner').textContent = 'You are working on this.'; step = 1; drawStep(); } },
  { title: 'Is it the last release?', go: 'Roll back to 3.8.1', body: '<dl class="ui-facts"><dt>Version 3.8.2</dt><dd>live at 14:08</dd><dt>First slow payment</dt><dd>14:10</dd><dt>What changed</dt><dd>New fraud check on every payment</dd><dt>Data changes</dt><dd>None, safe to roll back</dd></dl>',
    run: (button) => {
      button.setAttribute('aria-busy', 'true'); button.textContent = 'Rolling back';
      setTimeout(() => { log.unshift(['done', 'Rolled back to 3.8.1', '14:33, by you']); step = 2; drawStep(); watch.start(15); }, 1400);
    } },
  { title: 'Watch it recover', go: null, body: '<p class="ui-number ui-xl" id="watch-left" role="timer"></p><p>The next half hour, sped up. Response time is now <b id="watch-ms"></b></p>' },
  { title: 'Payments are normal again', go: 'Resolve incident', body: '<label class="ui-field">Summary for the team<textarea>Version 3.8.2 made payments slow. Rolled back to 3.8.1. The new fraud check needs a time limit before we release it again.</textarea></label>',
    run: () => { resolved = true; log[1] = ['done', 'Payments were slow', '14:10 to 15:00, resolved by you']; $('runbook').close(); render(); ui.toast('Incident resolved in 50 minutes'); } },
];
function drawStep() {
  const s = STEPS[step], button = $('step-go');
  $('steps').innerHTML = STEPS.map((_, i) => `<i data-state="${i < step ? 'done' : i === step ? 'now' : 'todo'}"></i>`).join('');
  $('step-title').textContent = s.title;
  $('step-body').innerHTML = s.body;
  $('runbook').style.setProperty('--value', '0%');
  button.removeAttribute('aria-busy');
  button.hidden = !s.go;
  button.textContent = s.go ?? '';
}
$('step-go').addEventListener('click', (e) => STEPS[step].run?.(e.currentTarget));
$('open').addEventListener('click', () => { if (!watch.running && $('step-go').getAttribute('aria-busy') !== 'true') drawStep(); $('runbook').showModal(); });
$('runbook').addEventListener('close', render);
render();
