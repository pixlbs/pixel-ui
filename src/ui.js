// Pixel UI behaviour. Small on purpose: dialogs, steppers, toasts, a timer, a line chart and a theme switch.
// Everything else is plain HTML and CSS.

if (typeof document !== 'undefined') document.addEventListener('click', (e) => {
  const button = e.target instanceof Element ? e.target.closest('button') : null;
  if (!button) return;

  // <button data-open="id"> opens a dialog, <button data-close> closes the one it is in
  if (button.dataset.open) document.getElementById(button.dataset.open)?.showModal();
  if ('close' in button.dataset) button.closest('dialog')?.close();

  // <div class="ui-stepper"><button data-step="-1">…<input type="number">…<button data-step="1">
  if (button.dataset.step) {
    const input = button.closest('.ui-stepper')?.querySelector('input');
    if (!input || input.disabled) return;
    const before = input.value;
    Number(button.dataset.step) < 0 ? input.stepDown() : input.stepUp();
    if (input.value !== before) for (const type of ['input', 'change']) input.dispatchEvent(new Event(type, { bubbles: true }));
  }
});

// On phones the app menu scrolls sideways: start at the page you are on
const showCurrent = () => document.querySelectorAll('.ui-side .ui-sidenav').forEach((nav) => {
  const here = nav.querySelector('[aria-current]');
  if (here) nav.scrollLeft += here.getBoundingClientRect().left - nav.getBoundingClientRect().left - 12;
});
if (typeof document !== 'undefined') {
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', showCurrent) : showCurrent();
  document.fonts?.ready.then(showCurrent); // the font changes the widths
}

// Theme switch: radios with value light, dark or "" (system) inside [data-theme-switch].
// The choice is kept in this browser. Load the script in the <head> to avoid a flash.
const KEY = 'ui-theme', root = typeof document === 'undefined' ? null : document.documentElement;
const own = root?.dataset.theme ?? ''; // what the page itself asks for
const system = () => (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
const paint = (value) => { value || own ? root.dataset.theme = value || own : delete root.dataset.theme; };
const showTheme = () => document.querySelectorAll('[data-theme-switch]').forEach((group) => {
  const radio = (value) => group.querySelector(`input[value="${value}"]`);
  const value = theme(), pick = (value ? radio(value) : radio('')) ?? radio(value || own || system());
  if (pick) pick.checked = true;
});
/** theme() gives the saved choice, or "" for the system setting. theme('dark') sets and keeps it. */
export function theme(value) {
  if (value === undefined) { try { value = localStorage.getItem(KEY); } catch { /* private mode */ } return value ?? ''; }
  try { value ? localStorage.setItem(KEY, value) : localStorage.removeItem(KEY); } catch { /* private mode */ }
  paint(value);
  showTheme();
}
if (root) {
  paint(theme());
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', showTheme) : showTheme();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', showTheme);
  document.addEventListener('change', (e) => {
    const group = e.target instanceof Element && e.target.closest('[data-theme-switch]');
    if (!group) return;
    // Without a System option, choosing what the system has means following it again
    const follow = !own && !group.querySelector('input[value=""]') && e.target.value === system();
    theme(follow ? '' : e.target.value);
  });
}

let current;
/** Short message at the bottom. toast('Saved') or toast('Logged 1h', { action: 'Undo', onAction }).
 *  With an action it stays until someone uses or closes it, unless you set `ms`. */
export function toast(text, { action, onAction, ms = action ? 0 : 5000 } = {}) {
  current?.remove();
  const node = document.createElement('div');
  node.className = 'ui-toast';
  node.setAttribute('role', 'status');
  document.body.append(node); // before the text, so screen readers announce it
  const label = document.createElement('span');
  label.textContent = text;
  node.append(label);

  // Keyboard users go back to where they were, or to the main content if that is gone
  let from = document.activeElement;
  node.addEventListener('focusin', (e) => { if (e.relatedTarget && !node.contains(e.relatedTarget)) from = e.relatedTarget; });
  const close = (after) => {
    const inside = node.contains(document.activeElement);
    clearTimeout(timeout);
    node.remove();
    after?.();
    if (!inside || document.activeElement !== document.body) return;
    const main = document.querySelector('main');
    if (from?.isConnected && from !== document.body) from.focus();
    else if (main) { main.tabIndex = -1; main.style.outline = 'none'; main.focus({ preventScroll: true }); }
  };
  const timeout = ms ? setTimeout(() => close(), ms) : 0;
  const button = (name, className, after) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = className;
    b.textContent = name;
    b.onclick = () => close(after);
    node.append(b);
    return b;
  };
  if (action) {
    button(action, 'ui-sm', onAction);
    button('×', 'ui-icon ui-sm').setAttribute('aria-label', 'Close message');
  }
  current = node;
  return node;
}

/** Countdown based on the clock, so it stays right when the phone locks.
 *  onTick gets { left, total, value }: seconds left, total seconds, and "70%" for --value.
 *  With `key` it survives a reload: call resume() on load. */
export function timer({ onTick, onEnd, key } = {}) {
  let end = 0, total = 0, id = 0;
  const save = () => {
    if (!key) return;
    try { end ? localStorage.setItem(key, JSON.stringify([end, total])) : localStorage.removeItem(key); } catch { /* private mode */ }
  };
  const halt = () => { clearInterval(id); end = 0; save(); };
  const tick = () => {
    if (!end) return;
    const ms = Math.max(0, end - Date.now());
    onTick?.({ left: Math.ceil(ms / 1000), total, value: `${(ms / 10 / total).toFixed(1)}%` });
    if (!ms) { halt(); onEnd?.(); }
  };
  const run = () => { clearInterval(id); id = setInterval(tick, 250); save(); tick(); };
  return {
    get running() { return end > 0; },
    start(seconds) { total = seconds; end = Date.now() + seconds * 1000; run(); },
    add(seconds) { if (end) { end += seconds * 1000; total = Math.max(total, (end - Date.now()) / 1000); run(); } },
    stop: halt,
    /** Continue a saved countdown. Returns false when there is none, or it already ran out. */
    resume() {
      try { [end, total] = JSON.parse(localStorage.getItem(key)) ?? [0, 0]; } catch { end = 0; }
      if (end <= Date.now()) { halt(); return false; }
      run();
      return true;
    },
  };
}

/** 75 → "1:15" */
export const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
/** 75 → "1h15m" */
export const duration = (minutes) => {
  const h = Math.floor(minutes / 60), m = Math.round(minutes % 60);
  return h ? `${h}h${m ? `${m}m` : ''}` : `${m}m`;
};

const esc = (text) => String(text).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const line = (part, x1, y1, x2, y2) => `<line data-part="${part}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;

/** One line over time in a <div class="ui-chart">, with values on hover, touch and arrow keys, and a table.
 *  chart(node, { label: 'Response time', points: [['10:00', 180], ['10:05', 210]], unit: 'ms', limit: 400 })
 *  Returns { update }: pass only what changed. */
export function chart(node, options) {
  let o = { points: [], unit: '', label: '' }, at = null, spot = () => 0;
  node.innerHTML = '<div data-part="plot" role="slider" tabindex="0" aria-readonly="true"></div><details><summary>Show as table</summary><div tabindex="0"><table></table></div></details>';
  const [plot, details] = node.children;
  const number = (n) => n.toLocaleString('en-GB', { maximumFractionDigits: 2 });
  const full = (n) => esc((o.format ?? ((v) => `${number(v)} ${o.unit}`.trim()))(n));

  function draw() {
    const { points, limit } = o, n = points.length, W = plot.clientWidth, H = plot.clientHeight;
    if (!W) return;
    const show = Math.min(at ?? n - 1, n - 1);
    plot.setAttribute('aria-label', o.label);
    plot.setAttribute('aria-valuemin', 0);
    plot.setAttribute('aria-valuemax', Math.max(0, n - 1));
    plot.setAttribute('aria-valuenow', Math.max(0, show));
    if (!n) { plot.setAttribute('aria-valuetext', 'No data yet'); plot.innerHTML = '<small>No data yet</small>'; return; }

    // Round steps for the axis, always including zero
    const values = points.map((p) => p[1]).concat(limit ?? []);
    const low = Math.min(0, ...values), high = Math.max(0, ...values), raw = (high - low || 1) / 3, size = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 2.5, 5, 10].find((m) => m * size >= raw * 0.999) * size;
    const from = Math.floor(low / step + 1e-9), to = Math.max(from + 1, Math.ceil(high / step - 1e-9));
    const marks = Array.from({ length: to - from + 1 }, (_, i) => Number(((from + i) * step).toPrecision(12)));
    const L = Math.max(...marks.map((m) => number(m).length)) * 7 + 12, R = 8, T = 32, B = 24;
    const x = (i) => (n < 2 ? (L + W - R) / 2 : L + i / (n - 1) * (W - L - R));
    const y = (v) => T + (1 - (v - marks[0]) / (marks.at(-1) - marks[0])) * (H - T - B);
    spot = (px) => (n < 2 ? 0 : Math.min(n - 1, Math.max(0, Math.round((px - L) / (W - L - R) * (n - 1)))));

    // As many time labels as fit
    let labels = points.map((p, i) => [p[0], i]).filter(([text]) => !o.ticks || o.ticks(text));
    const room = Math.max(2, Math.floor((W - L - R) / (Math.max(1, ...labels.map(([text]) => String(text).length)) * 7 + 28)));
    const every = Math.ceil(labels.length / room);
    labels = labels.filter((_, i) => i % every === 0);
    const side = (i) => (x(i) > W - 24 ? 'end' : 'middle');

    const [label, value] = points[show];
    plot.setAttribute('aria-valuetext', `${label}, ${(o.format ?? ((v) => `${number(v)} ${o.unit}`.trim()))(value)}`);
    plot.innerHTML = `<svg aria-hidden="true">
      ${marks.map((m) => `${line('grid', L, y(m), W - R, y(m))}<text x="${L - 8}" y="${y(m) + 4}" text-anchor="end">${number(m)}</text>`).join('')}
      ${labels.map(([text, i]) => `<text x="${x(i)}" y="${H - 4}" text-anchor="${side(i)}">${esc(text)}</text>`).join('')}
      ${limit == null ? '' : line('limit', L, y(limit), W - R, y(limit))}
      <polyline data-part="line" points="${points.map((p, i) => `${x(i)},${y(p[1])}`).join(' ')}"/>
      ${limit == null ? '' : `<text data-part="limit-text" x="${L + 6}" y="${y(limit) - 6}">Limit ${full(limit)}</text>`}
      ${at === null ? '' : line('cross', x(show), T, x(show), H - B)}
      <circle data-part="dot" r="5" cx="${x(show)}" cy="${y(value)}"/></svg>
      ${at === null ? '' : `<div data-part="tip" aria-hidden="true">${esc(label)}, <b>${full(value)}</b></div>`}`;
    const tip = plot.querySelector('[data-part=tip]');
    if (tip) tip.style.left = `${Math.min(W - tip.offsetWidth, Math.max(0, x(show) - tip.offsetWidth / 2))}px`;
  }
  const table = () => {
    if (details.open) details.querySelector('table').innerHTML = `<thead><tr><th>${esc(o.head ?? 'Time')}</th><th class="ui-num">${esc(o.label)}</th></tr></thead><tbody>${o.points.map(([text, v]) => `<tr><td>${esc(text)}</td><td class="ui-num">${full(v)}</td></tr>`).reverse().join('')}</tbody>`;
  };
  const go = (i) => { at = i; draw(); };
  const point = (e) => go(spot(e.clientX - plot.getBoundingClientRect().left));

  plot.addEventListener('pointerdown', point);
  plot.addEventListener('pointermove', point);
  plot.addEventListener('pointerleave', () => go(null));
  plot.addEventListener('blur', () => go(null));
  plot.addEventListener('keydown', (e) => {
    const last = o.points.length - 1, now = Math.min(at ?? last, last);
    const to = { ArrowLeft: now - 1, ArrowDown: now - 1, ArrowRight: now + 1, ArrowUp: now + 1, Home: 0, End: last }[e.key];
    if (to === undefined || last < 0) return;
    e.preventDefault();
    go(Math.min(last, Math.max(0, to)));
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && at !== null) go(null); });
  details.addEventListener('toggle', table);
  new ResizeObserver(draw).observe(plot);

  const update = (changes) => { o = { ...o, ...changes }; draw(); table(); };
  update(options);
  return { update };
}
