/* One source for the made-up audit plan counts.
   Count check: node assets/work/audit.js (throws if a count doesn't add up). */
(function () {
  'use strict';
  const audit = {
    officePeople: 11, homes: 400, requestWeeks: 6, requests: 212, viaPortal: 151, viaPhone: 61, slowPortal: 26, slowPhone: 10,
    workOrderIn2Days: 176, slow: 36, waitingOnOwner: 29, businessDays: 2, repairCallHours: 9,
    inboxWeeks: 2, inbox: 184, fourQuestions: 138, questionKinds: 4, leasingDeskHours: 20,
    statementHours: 15, copyingHours: 11, invoiceMonths: 3, invoices: 260,
    onTime: 213, invoiceDays: 10, lateVendors: 3,
    claimsTotal: 6, held: 2, partly: 2, didntHold: 2,
    claims: [
      { id: 1, result: 'didntHold' }, { id: 2, result: 'partly' },
      { id: 3, result: 'held' }, { id: 4, result: 'held' },
      { id: 5, result: 'partly' }, { id: 6, result: 'didntHold' }
    ],
    fixes: [
      { rank: 1, type: 'Process fix', hours: 6, setupDays: 1, score: 6 },
      { rank: 2, type: 'Automation, no AI', hours: 8, setupDays: 2, score: 4 },
      { rank: 3, type: 'AI', hours: 10, setupDays: 5, score: 2 }
    ],
    goalPercent: 5, baselineWeeks: 2
  };
  const percent = (part, total) => Math.round(part / total * 100);
  function assert(ok, message) { if (!ok) throw new Error('Audit plan counts: ' + message); }
  Object.entries(audit).forEach(([key, value]) => {
    if (typeof value === 'number') assert(Number.isInteger(value) && value > 0, key + ' is a positive whole count');
  });
  assert(audit.viaPortal <= audit.requests && audit.workOrderIn2Days <= audit.requests, 'repair subsets');
  assert(audit.slow === audit.requests - audit.workOrderIn2Days, 'slow requests are the rest');
  assert(audit.viaPortal + audit.viaPhone === audit.requests && audit.slowPortal + audit.slowPhone === audit.slow, 'phone and portal requests');
  assert(audit.waitingOnOwner <= audit.slow, 'waiting on owner is part of the slow requests');
  assert(audit.fourQuestions <= audit.inbox, 'inbox subsets');
  assert(audit.copyingHours <= audit.statementHours && audit.fixes[1].hours <= audit.copyingHours, 'statement hours');
  assert(audit.fixes[2].hours <= audit.leasingDeskHours, 'leasing hours');
  assert(audit.onTime <= audit.invoices && audit.lateVendors <= audit.invoices - audit.onTime, 'invoice subsets');
  assert(audit.held + audit.partly + audit.didntHold === audit.claimsTotal, 'claim totals');
  assert(audit.claims.length === audit.claimsTotal && new Set(audit.claims.map(claim => claim.id)).size === audit.claimsTotal, 'six unique claims');
  ['held', 'partly', 'didntHold'].forEach(result => {
    assert(audit.claims.filter(claim => claim.result === result).length === audit[result], result + ' claim count');
  });
  assert(percent(audit.slowPhone, audit.viaPhone) === 16 && percent(audit.slowPortal, audit.viaPortal) === 17 && percent(audit.workOrderIn2Days, audit.requests) === 83 && percent(audit.waitingOnOwner, audit.requests) === 14 && percent(audit.fourQuestions, audit.inbox) === 75 && percent(audit.onTime, audit.invoices) === 82, 'rounded percentages');
  assert(audit.fixes.length === 3, 'three ranked fixes');
  const hoursNow = [audit.repairCallHours, audit.copyingHours, audit.leasingDeskHours];
  const hoursLeft = audit.fixes.map((fix, index) => hoursNow[index] - fix.hours);
  assert(hoursLeft.every(hours => hours > 0), 'each fix leaves some hours');
  audit.fixes.forEach((fix, index) => {
    assert(fix.rank === index + 1 && fix.hours > 0 && fix.setupDays > 0, 'rank and positive estimates');
    assert(fix.score === fix.hours / fix.setupDays, 'hours per setup day');
    if (index) assert(audit.fixes[index - 1].score > fix.score, 'strictly descending scores');
  });
  const aiFixes = audit.fixes.filter(fix => fix.type === 'AI').length;
  assert(aiFixes === 1, 'exactly one AI fix');
  assert(audit.goalPercent < percent(audit.waitingOnOwner, audit.requests), 'goal below starting percentage');
  if (typeof document === 'undefined') return;

  const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six'];
  const title = word => word[0].toUpperCase() + word.slice(1);
  const values = Object.assign({}, audit, {
    slowPhonePercent: percent(audit.slowPhone, audit.viaPhone) + '%', slowPortalPercent: percent(audit.slowPortal, audit.viaPortal) + '%',
    workOrderPercent: percent(audit.workOrderIn2Days, audit.requests) + '%',
    waitingPercent: percent(audit.waitingOnOwner, audit.requests) + '%',
    questionsPercent: percent(audit.fourQuestions, audit.inbox) + '%',
    onTimePercent: percent(audit.onTime, audit.invoices) + '%',
    goalPercent: audit.goalPercent + '%', aiFixes, fixesTotal: audit.fixes.length,
    requestWeeksTitle: title(words[audit.requestWeeks]), requestWeeksWord: words[audit.requestWeeks],
    inboxWeeksTitle: title(words[audit.inboxWeeks]), invoiceMonthsTitle: title(words[audit.invoiceMonths]),
    lateVendorsTitle: title(words[audit.lateVendors]), lateVendorsWord: words[audit.lateVendors],
    questionKindsWord: words[audit.questionKinds], baselineWeeksWord: words[audit.baselineWeeks],
    fix1DaysWord: audit.fixes[0].setupDays === 0.5 ? 'half a day' : audit.fixes[0].setupDays + (audit.fixes[0].setupDays === 1 ? ' day' : ' days')
  });
  audit.fixes.forEach(fix => {
    values['fix' + fix.rank + 'Rank'] = fix.rank;
    values['fix' + fix.rank + 'Hours'] = fix.hours;
    values['fix' + fix.rank + 'Left'] = hoursLeft[fix.rank - 1];
    values['fix' + fix.rank + 'Days'] = fix.setupDays;
    values['fix' + fix.rank + 'Score'] = fix.score;
  });
  document.querySelectorAll('[data-audit]').forEach(el => {
    assert(Object.hasOwn(values, el.dataset.audit), 'known page value: ' + el.dataset.audit);
    el.textContent = values[el.dataset.audit];
  });
  const rows = Array.from(document.querySelectorAll('[data-claim]'));
  assert(rows.length === audit.claimsTotal && new Set(rows.map(row => Number(row.dataset.claim))).size === audit.claimsTotal, 'ledger row count');
  rows.forEach(row => assert(audit.claims.some(claim => claim.id === Number(row.dataset.claim)), 'known ledger claim'));
  const buttons = document.querySelectorAll('[data-claim-filter]');
  buttons.forEach(button => button.addEventListener('click', () => {
    const selected = button.dataset.claimFilter;
    let shown = 0;
    rows.forEach(row => {
      const claim = audit.claims.find(item => item.id === Number(row.dataset.claim));
      row.hidden = selected !== 'all' && claim.result !== selected;
      if (!row.hidden) shown++;
    });
    buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    document.getElementById('audit-count').textContent = 'Showing ' + shown + ' of ' + audit.claimsTotal;
  }));
  document.querySelector('.audit-filter').hidden = false;
})();
