/* One source for the made-up audit counts and the small interactive selection.
   Count check: node assets/work/catalog.js (throws if a count doesn't add up). */
(function () {
  'use strict';
  const audit = {
    listings: 412, tagged: 288, withoutTags: 124, firm: 217, firmSoft: 154,
    conflicts: 154, preset: 132, otherConflicts: 22, rated: 219, unrated: 69,
    reviewed: 40, matched: 37, secondLook: 3, requests: 20, picks: 40,
    oldOppositePicks: 9, newConflicts: 0, newOppositePicks: 0,
    softMax: 3, mediumMax: 6, firmMax: 10, plushMax: 2
  };
  // Each row: name, construction, old tags, spec sheet firmness, pillow top.
  const mattresses = [
    ['Ashby Foam 10', 'Foam', ['Firm'], 8, false],
    ['Corliss Latex', 'Latex', ['Medium'], 5, false],
    ['Bramwell Hybrid 12', 'Hybrid', ['Firm', 'Medium', 'Soft', 'Cooling'], 8, false],
    ['Bramwell Hybrid 10', 'Hybrid', ['Firm', 'Medium', 'Soft', 'Cooling'], 5, false],
    ['Linden Pillow Top', 'Pillow top', ['Soft', 'Plush'], 2, true],
    ['Quarry Firm', 'Foam', ['Firm'], 9, false],
    ['Harlow Hybrid', 'Hybrid', ['Firm', 'Medium', 'Soft', 'Cooling'], 3, false],
    ['Sable Medium', 'Foam', ['Medium'], 6, false],
    ['Wren Foam 8', 'Foam', ['Soft'], 3, false],
    ['Tamsin Latex Plus', 'Latex', ['Medium'], null, false],
    ['Ostler Hybrid', 'Hybrid', ['Firm', 'Medium', 'Soft', 'Cooling'], 7, false],
    ['Fenwick Plush', 'Hybrid', ['Firm', 'Medium', 'Soft', 'Cooling'], 1, true]
  ];
  const percent = (a, b) => Math.round(a / b * 100) + '%';
  function comfort(row) {
    const rating = row[3];
    if (rating === null) return null;
    if (row[4] && rating <= audit.plushMax) return 'Plush';
    return rating <= audit.softMax ? 'Soft' : rating <= audit.mediumMax ? 'Medium' : 'Firm';
  }
  function assert(ok, message) { if (!ok) throw new Error('Catalog counts: ' + message); }
  assert(Object.values(audit).every(n => Number.isInteger(n) && n >= 0), 'nonnegative whole counts');
  assert(audit.tagged + audit.withoutTags === audit.listings, 'all listings');
  assert(audit.rated + audit.unrated === audit.tagged, 'rated and unrated');
  assert(audit.preset + audit.otherConflicts === audit.conflicts, 'contradictions');
  assert(audit.firmSoft <= audit.firm && audit.firm <= audit.tagged && audit.firmSoft <= audit.conflicts, 'Firm subset');
  assert(audit.matched + audit.secondLook === audit.reviewed && audit.reviewed <= audit.rated, 'staff review');
  assert(audit.requests * 2 === audit.picks && audit.oldOppositePicks <= audit.picks, 'paired requests');
  assert(audit.newConflicts === 0 && audit.newOppositePicks === 0, 'new counts');
  assert(percent(audit.firmSoft, audit.firm) === '71%' && percent(audit.preset, audit.conflicts) === '86%' && percent(audit.conflicts, audit.tagged) === '53%' && percent(audit.oldOppositePicks, audit.picks) === '23%', 'rounded percentages');
  assert(mattresses.length === 12 && new Set(mattresses.map(r => r[0])).size === mattresses.length, 'unique demo rows');
  mattresses.forEach(r => {
    assert(r[3] === null || Number.isInteger(r[3]) && r[3] >= 1 && r[3] <= audit.firmMax, 'firmness range');
    assert(r[1] !== 'Hybrid' || r[2].join(',') === 'Firm,Medium,Soft,Cooling', 'hybrid preset');
    assert(r[3] === null ? comfort(r) === null : ['Firm', 'Medium', 'Soft', 'Plush'].includes(comfort(r)), 'one new comfort tag');
  });
  if (typeof document === 'undefined') return;
  const values = Object.assign({}, audit, {
    firmPercent: percent(audit.firmSoft, audit.firm), presetPercent: percent(audit.preset, audit.conflicts),
    conflictPercent: percent(audit.conflicts, audit.tagged), oldPicksPercent: percent(audit.oldOppositePicks, audit.picks), demoSize: mattresses.length
  });
  document.querySelectorAll('[data-audit]').forEach(el => { el.textContent = values[el.dataset.audit]; });
  let version = 'old', selected = 'Firm';
  const opposite = tag => selected === 'Firm' ? tag === 'Soft' || tag === 'Plush' : selected === 'Soft' || selected === 'Plush' ? tag === 'Firm' : false;
  function card(row, tags) {
    const article = document.createElement('article'); article.className = 'catalog-card';
    const h = document.createElement('h3'); h.textContent = row[0]; article.appendChild(h);
    const type = document.createElement('p'); type.textContent = row[1]; article.appendChild(type);
    const pills = document.createElement('div'); pills.className = 'catalog-tags';
    tags.forEach(tag => {
      const pill = document.createElement('span'); pill.className = 'ws-pill ' + (opposite(tag) ? 'ws-pill--dup' : 'ws-pill--ok');
      pill.textContent = tag + (opposite(tag) ? ' (opposite)' : ''); pills.appendChild(pill);
    });
    article.appendChild(pills);
    if (version === 'new') {
      const reason = document.createElement('p'); reason.className = 'catalog-reason';
      reason.textContent = row[3] === null ? 'No rating yet, left for staff' : 'Spec sheet firmness ' + row[3] + ' of ' + audit.firmMax + (comfort(row) === 'Plush' ? ', with a pillow top' : '');
      article.appendChild(reason);
    }
    return article;
  }
  function render() {
    const rows = mattresses.map(row => ({row, tags: version === 'old' ? row[2] : [comfort(row)].filter(Boolean)})).filter(item => item.tags.includes(selected) || version === 'new' && selected === 'Soft' && item.tags.includes('Plush'));
    const count = rows.filter(item => item.tags.some(opposite)).length;
    document.getElementById('catalog-count').textContent = rows.length + (rows.length === 1 ? ' result, ' : ' results, ') + count + ' also tagged ' + (selected === 'Firm' ? 'Soft or Plush' : selected === 'Medium' ? 'an opposite comfort (none for Medium)' : 'Firm');
    const results = document.getElementById('catalog-results'); results.replaceChildren();
    rows.forEach(item => results.appendChild(card(item.row, item.tags)));
    if (!rows.length) { const p = document.createElement('p'); p.textContent = 'No matches in this selection.'; results.appendChild(p); }
    const unrated = document.getElementById('catalog-unrated'); unrated.replaceChildren();
    if (version === 'new') {
      const h = document.createElement('h3'); h.textContent = 'Left out of comfort filters'; unrated.appendChild(h);
      const grid = document.createElement('div'); grid.className = 'catalog-grid';
      mattresses.filter(r => r[3] === null).forEach(r => grid.appendChild(card(r, []))); unrated.appendChild(grid);
    }
  }
  function bind(attribute, update) {
    const buttons = document.querySelectorAll('[' + attribute + ']');
    buttons.forEach(button => button.addEventListener('click', () => {
      update(button.getAttribute(attribute));
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button))); render();
    }));
  }
  bind('data-tags', value => { version = value; });
  bind('data-comfort', value => { selected = value; });
  render();
})();
