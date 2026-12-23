/* Work sample: a small weekly dashboard for a made-up print and sign shop. I made up every number.
   On-time and late colours checked with the dataviz palette validator on white (all checks pass). */
(function () {
  const ONTIME = "#00806b", LATE = "#b98219";
  const WEEKS = ["Sep 21", "Sep 28", "Oct 5", "Oct 12", "Oct 19", "Oct 26", "Nov 2", "Nov 9", "Nov 16", "Nov 23", "Nov 30", "Dec 7"];
  const PROOF_REMINDERS = 6; // index of the week proof reminders started (Nov 2)
  const P = {
    signs: { name: "Signs", jobsIn: [14,15,13,16,14,15,14,16,15,13,16,15], quotes: [19,21,18,22,20,21,19,22,21,17,23,21], finished: [13,15,14,15,14,14,15,15,16,13,15,15], late: [3,3,2,3,3,2,2,1,1,1,1,1], repeat: [6,7,6,8,6,7,7,8,8,7,9,8] },
    print: { name: "Print", jobsIn: [31,33,30,34,32,35,33,36,34,29,37,35], quotes: [26,28,25,29,27,30,28,31,29,24,32,30], finished: [30,32,31,33,32,34,33,35,35,30,35,34], late: [5,6,5,6,5,6,4,3,2,2,3,2], repeat: [18,19,17,20,18,21,20,22,21,18,23,22] },
    wraps: { name: "Vehicle wraps", jobsIn: [5,4,6,5,5,6,5,6,5,4,6,5], quotes: [9,8,10,9,10,11,9,10,10,7,11,9], finished: [4,5,5,5,5,5,6,5,6,4,5,6], late: [1,2,1,2,1,2,1,1,0,1,0,1], repeat: [1,1,2,1,2,2,1,2,2,1,2,2] }
  };
  const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
  const DAYNAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
  // The day each late job was due, one entry a week (0 is Monday, 4 is Friday). Each entry has as many days as that week has late jobs.
  const LATE_DUE = {
    signs: ["144", "034", "24", "134", "024", "34", "24", "4", "1", "4", "2", "3"],
    print: ["01244", "013444", "02344", "112344", "02444", "013344", "0244", "134", "24", "03", "124", "24"],
    wraps: ["4", "13", "2", "04", "4", "23", "4", "1", "", "0", "", "4"]
  };

  const $ = (id) => document.getElementById(id);
  const fmt = (n) => Math.round(n).toLocaleString("en-US");
  const pct = (a, b) => (b ? ((100 * a) / b).toFixed(1) + "%" : "0%");
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };

  let who = "all", weeks = 12;
  const tip = $("db-tip");

  function series() {
    const keys = who === "all" ? Object.keys(P) : [who];
    const start = 12 - weeks;
    return WEEKS.slice(start).map((w, k) => {
      const i = start + k;
      let jobsIn = 0, quotes = 0, finished = 0, late = 0, repeat = 0;
      keys.forEach((key) => { const p = P[key]; jobsIn += p.jobsIn[i]; quotes += p.quotes[i]; finished += p.finished[i]; late += p.late[i]; repeat += p.repeat[i]; });
      return { i, week: w, jobsIn, quotes, finished, late, repeat, ontime: finished - late };
    });
  }
  function lateRate(from, to) { // for the same work types
    const keys = who === "all" ? Object.keys(P) : [who];
    let b = 0, m = 0;
    for (let i = from; i < to; i++) keys.forEach((k) => { b += P[k].finished[i]; m += P[k].late[i]; });
    return pct(m, b);
  }
  function byDay(rows) { // counted from the jobs themselves, so the work types always add up to "All work"
    const out = [0, 0, 0, 0, 0];
    (who === "all" ? Object.keys(P) : [who]).forEach((k) => rows.forEach((r) => [...LATE_DUE[k][r.i]].forEach((day) => { out[+day]++; })));
    return out;
  }

  // The numbers sit right above their bar, so the pointer can move onto them. A bar shows its numbers while the pointer
  // is on it or it has the focus (or was tapped); the pointer wins. Escape hides them until the next bar.
  let hideTimer, current = null, hovered = null, held = null, dismissed = false;
  function place() {
    const b = current.hit.getBoundingClientRect(), r = tip.getBoundingClientRect();
    const left = Math.min(b.left + b.width / 2 - r.width / 2, document.documentElement.clientWidth - r.width - 8);
    const above = b.top - r.height + 2;
    tip.style.left = Math.max(8, left) + "px"; tip.style.top = (above < 8 ? b.bottom - 2 : above) + "px";
  }
  function update() {
    const next = dismissed ? null : hovered || held;
    if (next !== current) {
      if (current) current.g.classList.remove("is-hover");
      current = next;
      if (!next) { tip.hidden = true; return; }
      next.g.classList.add("is-hover");
      tip.innerHTML = next.html; tip.hidden = false;
    }
    if (current) place();
  }
  const leave = () => { clearTimeout(hideTimer); hideTimer = setTimeout(() => { hovered = null; update(); }, 200); };
  tip.addEventListener("pointerenter", () => clearTimeout(hideTimer));
  tip.addEventListener("pointerleave", leave);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") { dismissed = true; update(); } });
  document.addEventListener("pointerdown", (e) => { if (!e.target.closest(".hit, #db-tip")) { held = null; update(); } });
  function hook(g, html) {
    const bar = { g, html, hit: g.querySelector(".hit") }, hit = bar.hit;
    hit.addEventListener("pointerenter", () => { clearTimeout(hideTimer); hovered = bar; dismissed = false; update(); });
    hit.addEventListener("pointerleave", leave);
    const hold = () => { held = bar; dismissed = false; update(); };
    hit.addEventListener("focus", hold); hit.addEventListener("click", hold);
    hit.addEventListener("blur", () => { if (held === bar) { held = null; update(); } });
  }
  // Redrawing replaces every bar, so the old numbers go first, and a focused bar gets its focus back.
  function redraw(draw) {
    const hits = () => [...document.querySelectorAll("#db-weeks .hit, #db-days .hit")];
    const at = hits().indexOf(document.activeElement), wasDismissed = dismissed;
    clearTimeout(hideTimer); hovered = held = null; update();
    draw();
    const again = at < 0 ? null : hits()[at];
    if (again) { again.focus({ preventScroll: true }); dismissed = wasDismissed; update(); }
  }
  // a bar whose top corners are rounded (4px) and whose foot sits square on the baseline
  function topRounded(x, y, w, h, r) {
    r = Math.min(r, w / 2, h);
    return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
  }
  function niceStep(v) { return v > 150 ? 50 : v > 60 ? 20 : v > 20 ? 10 : 5; }

  function drawWeeks(rows) {
    const box = $("db-weeks"); box.innerHTML = "";
    const W = box.clientWidth, H = box.clientHeight, m = { l: 34, r: 4, t: 26, b: 26 };
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "On time and late jobs finished each week. The table below has the numbers." }, box);
    const pw = W - m.l - m.r, ph = H - m.t - m.b;
    const top = Math.max(1, ...rows.map((r) => r.finished)), step = niceStep(top), max = Math.ceil(top / step) * step;
    const y = (v) => m.t + ph - (v / max) * ph;
    const grid = el("g", { class: "grid" }, svg);
    for (let v = 0; v <= max; v += step) { el("line", { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v) }, grid); el("text", { x: m.l - 8, y: y(v) + 4, "text-anchor": "end" }, svg).textContent = fmt(v); }
    const band = pw / rows.length, bw = Math.min(40, band * 0.62), every = band < 46 ? 2 : 1;
    rows.forEach((r, k) => {
      const x0 = m.l + k * band, x = x0 + (band - bw) / 2;
      const g = el("g", { class: "bar" }, svg);
      el("rect", { class: "hl", x: x0, y: m.t, width: band, height: ph, fill: "transparent" }, g);
      const ontimeTop = y(r.ontime), lateTop = y(r.finished);
      el("rect", { x, y: ontimeTop, width: bw, height: m.t + ph - ontimeTop, fill: ONTIME }, g);
      el("path", { d: topRounded(x, lateTop, bw, Math.max(0, ontimeTop - lateTop - 2), 4), fill: LATE }, g);
      if (k % every === 0 || k === rows.length - 1 && every === 1) el("text", { x: x0 + band / 2, y: H - 6, "text-anchor": "middle" }, svg).textContent = r.week;
      const hit = el("rect", { class: "hit", x: x0, y: m.t - 20, width: band, height: ph + 20, tabindex: 0, role: "img",
        "aria-label": `Week of ${r.week}: On time: ${r.ontime}, Late: ${r.late} (${pct(r.late, r.finished)}), Quotes sent: ${r.quotes}` }, g);
      hook(g, `<b>Week of ${r.week}</b><i style="background:${ONTIME}"></i>On time: ${r.ontime}<br><i style="background:${LATE}"></i>Late: ${r.late} (${pct(r.late, r.finished)})<br>Quotes sent: ${r.quotes}`);
    });
    const at = rows.findIndex((r) => r.i === PROOF_REMINDERS);
    if (at > 0) {
      const xl = m.l + at * band;
      el("line", { class: "note-line", x1: xl, x2: xl, y1: m.t - 18, y2: m.t + ph }, svg);
      el("text", { class: "note-text", x: xl + 6, y: m.t - 10 }, svg).textContent = "Proof reminders start";
    } else if (rows[0].i >= PROOF_REMINDERS) {
      el("text", { class: "note-text", x: m.l, y: m.t - 10 }, svg).textContent = "All weeks after proof reminders started";
    }
  }

  function drawDays(counts) {
    const box = $("db-days"); box.innerHTML = "";
    const W = box.clientWidth, H = box.clientHeight, m = { l: 4, r: 4, t: 26, b: 26 };
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Late jobs by the day they were due: " + DAYNAMES.map((d, i) => d + " " + counts[i]).join(", ") }, box);
    const pw = W - m.l - m.r, ph = H - m.t - m.b, max = Math.max(1, ...counts);
    const band = pw / 5, bw = Math.min(36, band * 0.56), total = counts.reduce((a, b) => a + b, 0);
    el("line", { x1: m.l, x2: W - m.r, y1: m.t + ph, y2: m.t + ph, stroke: "rgb(21 60 50 / .18)" }, svg);
    counts.forEach((c, i) => {
      const x0 = m.l + i * band, x = x0 + (band - bw) / 2, h = (c / max) * ph;
      const g = el("g", { class: "bar" }, svg);
      el("rect", { class: "hl", x: x0, y: m.t, width: band, height: ph, fill: "transparent" }, g);
      if (h > 0) el("path", { d: topRounded(x, m.t + ph - h, bw, h, 4), fill: LATE }, g);
      el("text", { class: "val", x: x0 + band / 2, y: m.t + ph - h - 7, "text-anchor": "middle" }, g).textContent = c;
      el("text", { x: x0 + band / 2, y: H - 6, "text-anchor": "middle" }, svg).textContent = DAYS[i];
      el("rect", { class: "hit", x: x0, y: m.t - 20, width: band, height: ph + 20, tabindex: 0, role: "img", "aria-label": `${DAYNAMES[i]}: ${c} late ${c === 1 ? "job" : "jobs"}` }, g);
      hook(g, `<b>${DAYNAMES[i]}s</b>${c} late ${c === 1 ? "job" : "jobs"}<br>${pct(c, total)} of all late jobs`);
    });
  }

  function render() {
    const rows = series();
    const sum = (key) => rows.reduce((s, r) => s + r[key], 0);
    const finished = sum("finished"), late = sum("late"), quotes = sum("quotes"), repeat = sum("repeat"), jobsIn = sum("jobsIn");
    const days = byDay(rows);
    $("db-tiles").innerHTML =
      `<div class="db__tile"><p>Jobs finished</p><p class="v">${fmt(finished)}</p><p class="d">of these, ${fmt(late)} were late</p></div>` +
      `<div class="db__tile"><p>Late jobs, ${weeks === 12 ? "all 12" : "last " + weeks} weeks</p><p class="v">${pct(late, finished)}</p><p class="d"><b>${lateRate(0, PROOF_REMINDERS)}</b> in the 6 weeks before proof reminders, <b>${lateRate(PROOF_REMINDERS, 12)}</b> in the 6 weeks after</p></div>` +
      `<div class="db__tile"><p>Quotes sent</p><p class="v">${fmt(quotes)}</p><p class="d">over ${weeks} weeks</p></div>` +
      `<div class="db__tile"><p>Jobs from repeat customers</p><p class="v">${fmt(repeat)}</p><p class="d">of ${fmt(jobsIn)} jobs that came in</p></div>`;
    redraw(() => { drawWeeks(rows); drawDays(days); });
    let t = '<caption class="sr-only">Weekly numbers</caption><thead><tr><th scope="col">Week of</th>' + ["Jobs in", "Quotes sent", "Finished", "Late", "Late rate", "Repeat customers"].map((label) => `<th class="num" scope="col">${label}</th>`).join("") + '</tr></thead><tbody>';
    rows.forEach((r) => (t += `<tr><td>${r.week}${r.i === PROOF_REMINDERS ? " (proof reminders start)" : ""}</td><td class="num">${r.jobsIn}</td><td class="num">${r.quotes}</td><td class="num">${r.finished}</td><td class="num">${r.late}</td><td class="num">${pct(r.late, r.finished)}</td><td class="num">${r.repeat}</td></tr>`));
    $("db-table").innerHTML = t + "</tbody>";
  }

  $("db-who").addEventListener("change", (e) => { who = e.target.value; render(); });
  document.querySelectorAll("[data-weeks]").forEach((b) => b.addEventListener("click", () => {
    weeks = +b.dataset.weeks;
    document.querySelectorAll("[data-weeks]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    render();
  }));
  let raf; new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(render); }).observe($("db-weeks"));
  addEventListener("scroll", () => { if (current) place(); }, { passive: true });
  render();
})();
