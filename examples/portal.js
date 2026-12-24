// The menu every portal example shares: <aside class="ui-side" data-page="Planning">
document.querySelectorAll('.ui-side').forEach((aside) => {
  const pages = { Operations: 'operations', Invoices: 'invoices', Planning: 'planning', Desks: 'desks', Timesheet: 'timesheet' };
  aside.ariaLabel = 'Menu';
  aside.innerHTML = `<strong>Meridian</strong><nav class="ui-sidenav" aria-label="Main">${Object.entries(pages).map(([name, file]) =>
    `<a href="${file}.html"${name === aside.dataset.page ? ' aria-current="page"' : ''}>${name}</a>`).join('')}</nav><footer><small>Made-up data</small>
      <fieldset class="ui-segment" data-theme-switch aria-label="Theme"><label><input type="radio" name="theme" value="light"> Light</label><label><input type="radio" name="theme" value="dark"> Dark</label></fieldset></footer>`;
});
