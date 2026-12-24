// Example: check invoices against their order. The checks are computed from the data below, which is made up.
const $ = (id) => document.getElementById(id);
const euro = (n) => n.toLocaleString('en-IE', { style: 'currency', currency: 'EUR' });
// line: [description, invoiced quantity, invoiced price, received quantity, agreed price]
const invoices = [
  { from: 'Kestrel Systems', town: 'Ghent', no: 'KS-2291', order: 'PO-1184', due: '14 January', iban: 'BE12 3456 7890 1234', known: 'BE12 3456 7890 1234',
    lines: [['Laptop 14 inch, 32 GB', 12, 1290, 10, 1290], ['Docking station', 12, 165, 12, 165], ['Delivery', 1, 45, 1, 45]] },
  { from: 'Harbour Cleaning', town: 'Antwerp', no: '2027-008', order: 'PO-1102', due: '16 January', iban: 'BE98 7654 3210 9876', known: 'BE98 7654 3210 9876',
    lines: [['Office cleaning, December', 1, 1480, 1, 1480]] },
  { from: 'Vos Print', town: 'Mechelen', no: 'VP-7710', order: 'PO-1190', due: '19 January', iban: 'LT55 0000 1111 2222 3333', known: 'BE44 1111 2222 3333',
    lines: [['Brochures, A5', 2000, 0.42, 2000, 0.42], ['Business cards', 500, 0.11, 500, 0.11]] },
  { from: 'Northgate Energy', town: 'Brussels', no: 'E-55120', order: 'PO-1075', due: '21 January', iban: 'BE31 2222 3333 4444', known: 'BE31 2222 3333 4444',
    lines: [['Electricity, December, kWh', 6200, 0.21, 6200, 0.18], ['Network costs', 1, 312.5, 1, 312.5]] },
  { from: 'Atelier Maes', town: 'Leuven', no: '27/003', order: 'PO-1177', due: '28 January', iban: 'BE77 5555 6666 7777', known: 'BE77 5555 6666 7777',
    lines: [['Meeting table, oak', 2, 1150, 2, 1150], ['Chair', 16, 189, 16, 189]] },
].map((x) => ({ ...x, status: null }));
let show = 'open', current = invoices[0];

const net = (v) => v.lines.reduce((s, [, q, p]) => s + q * p, 0);
const total = (v) => net(v) * 1.21;
/** Each check: [ok, name, explanation] */
function checks(v) {
  const qty = v.lines.filter(([, q, , got]) => q > got), price = v.lines.filter(([, , p, , agreed]) => p > agreed);
  return [
    [true, 'Order', `Matches ${v.order}`],
    [!qty.length, 'Quantity', qty.length ? qty.map(([d, q, p, got]) => `${d}: ${q} invoiced, ${got} received. ${euro((q - got) * p)} too much.`).join(' ') : 'Everything was received'],
    [!price.length, 'Price', price.length ? price.map(([d, q, p, , a]) => `${d}: ${euro(p)} instead of ${euro(a)}. ${euro((p - a) * q)} too much.`).join(' ') : 'As agreed in the order'],
    [v.iban === v.known, 'Bank account', v.iban === v.known ? 'Same as last time' : `New account. Last time it was ${v.known}. Call the supplier on a number you already have.`],
  ];
}
const failed = (v) => checks(v).filter(([ok]) => !ok);
const visible = () => invoices.filter((v) => (show === 'open') === !v.status);

function render() {
  const list = visible();
  if (!list.includes(current)) current = list[0] ?? null;
  $('n-open').textContent = `To check ${invoices.filter((v) => !v.status).length}`;
  $('n-done').textContent = `Handled ${invoices.filter((v) => v.status).length}`;
  $('list').innerHTML = list.map((v) => {
    const bad = failed(v);
    const [s, t] = v.status ? ['done', v.status] : bad.length ? ['problem', bad[0][1]] : ['todo', 'Matches'];
    return `<li><button type="button" data-no="${v.no}" aria-pressed="${v === current}"><b>${v.from}</b><span>${euro(total(v))}</span><small style="grid-column: auto">Due ${v.due}</small><span class="ui-state" data-state="${s}">${t}</span></button></li>`;
  }).join('');
  if (!current) {
    $('detail').innerHTML = `<div class="ui-empty"><h2>${show === 'open' ? 'All invoices are checked' : 'Nothing handled yet'}</h2><p>${show === 'open' ? `${euro(invoices.filter((v) => v.status === 'Approved').reduce((s, v) => s + total(v), 0))} is ready for payment.` : 'Approved and returned invoices appear here.'}</p></div>`;
    return;
  }
  const v = current, bad = failed(v), flag = (wrong, text) => (wrong ? `<mark>${text}</mark>` : text);
  $('detail').innerHTML = `
    <header class="ui-row ui-between"><div><h2 style="margin: 0; font-size: 1.5rem">${v.from}</h2><small>${v.no}, ${v.order}</small></div>
      <div class="ui-row">${v.status ? `<span class="ui-state" data-state="done">${v.status}</span><button type="button" data-do="reopen">Reopen</button>`
        : bad.length ? '<button type="button" data-do="override">Approve anyway</button><button type="button" class="ui-primary" data-do="return">Return to supplier</button>'
        : '<button type="button" data-do="return">Return to supplier</button><button type="button" class="ui-primary" data-do="approve">Approve</button>'}</div></header>
    <div class="view">
      <article class="paper" aria-label="Invoice ${v.no}">
        <div class="ui-row ui-between" style="align-items: start"><div><h3>${v.from}</h3><p>${v.town}, Belgium</p></div><div style="text-align: end"><p><b>Invoice ${v.no}</b></p><p>Due ${v.due} 2027</p></div></div>
        <div class="ui-scroll" tabindex="0" role="region" aria-label="Invoice lines"><table><thead><tr><th>Description</th><th class="ui-num">Quantity</th><th class="ui-num">Price</th><th class="ui-num">Amount</th></tr></thead><tbody>
        ${v.lines.map(([d, q, p, got, a]) => `<tr><td>${d}</td><td class="ui-num">${flag(q > got, q.toLocaleString('en-IE'))}</td><td class="ui-num">${flag(p > a, euro(p))}</td><td class="ui-num">${euro(q * p)}</td></tr>`).join('')}</tbody></table></div>
        <div class="foot"><span>Net</span><span>${euro(net(v))}</span><span>VAT 21%</span><span>${euro(net(v) * 0.21)}</span><b>To pay</b><b>${euro(total(v))}</b></div>
        <p style="margin-block-start: 2rem">Pay to ${flag(v.iban !== v.known, v.iban)}</p>
      </article>
      <section><h3 style="margin: 0">${bad.length ? `${bad.length === 1 ? 'One thing does' : `${bad.length} things do`} not match` : 'Everything matches'}</h3>
        <ul class="checks">${checks(v).map(([ok, name, why]) => `<li><span class="ui-state" data-state="${ok ? 'done' : 'problem'}">${name}</span><small>${why}</small></li>`).join('')}</ul></section>
    </div>`;
}

function handle(v, status) {
  const list = visible(), after = list[list.indexOf(v) + 1] ?? list[list.indexOf(v) - 1] ?? null;
  v.status = status;
  current = after;
  render();
  $('detail').focus();
  ui.toast(`${v.from}: ${status.toLowerCase()}`, { action: 'Undo', onAction: () => { v.status = null; show = 'open'; document.querySelector('[value=open]').checked = true; current = v; render(); } });
}
$('list').addEventListener('click', (e) => {
  const b = e.target.closest('[data-no]');
  if (!b) return;
  current = invoices.find((v) => v.no === b.dataset.no);
  render();
  $('list').querySelector('[aria-pressed=true]').focus({ preventScroll: true });
  if (matchMedia('(width < 60rem)').matches) $('detail').scrollIntoView();
});
$('detail').addEventListener('click', (e) => {
  const action = e.target.closest('[data-do]')?.dataset.do;
  if (action === 'approve') handle(current, 'Approved');
  if (action === 'return') handle(current, 'Returned');
  if (action === 'reopen') { current.status = null; render(); $('detail').focus(); ui.toast('Moved back to To check'); }
  if (action === 'override') { $('rwhat').textContent = failed(current).map(([, , why]) => why).join(' '); $('rtext').value = ''; $('reason').returnValue = ''; $('reason').showModal(); }
});
$('reason').addEventListener('close', () => { if ($('reason').returnValue === 'ok') handle(current, 'Approved'); });
document.querySelectorAll('[name=show]').forEach((r) => r.addEventListener('change', () => { show = r.value; current = null; render(); }));
render();
