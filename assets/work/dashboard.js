/* Work sample: a small weekly dashboard for a made-up dental office. Every number is invented.
   Kept and no-show colours checked with the dataviz palette validator on white (all checks pass). */
(function () {
  const KEPT = "#00806b", MISS = "#b98219";
  const WEEKS = ["Sep 21", "Sep 28", "Oct 5", "Oct 12", "Oct 19", "Oct 26", "Nov 2", "Nov 9", "Nov 16", "Nov 23", "Nov 30", "Dec 7"];
  const REMINDERS = 6; // index of the week reminder texts started (Nov 2)
  const P = {
    brooks:  { name: "Dr. Brooks",   avg: 310, booked: [62, 64, 60, 66, 63, 65, 61, 64, 66, 63, 65, 62], miss: [8, 7, 8, 9, 7, 8, 6, 4, 3, 4, 3, 3] },
    moreau:  { name: "Dr. Moreau",   avg: 285, booked: [48, 50, 47, 52, 49, 51, 46, 50, 52, 49, 51, 48], miss: [6, 7, 5, 6, 7, 6, 5, 3, 3, 2, 3, 2] },
    hygiene: { name: "Hygiene team", avg: 145, booked: [88, 90, 86, 92, 89, 91, 87, 90, 93, 89, 92, 90], miss: [11, 12, 10, 12, 11, 12, 9, 5, 5, 4, 5, 4] }
  };
  const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
  const DAYNAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
  const DAYW = [0.18, 0.31, 0.17, 0.19, 0.15];

  const $ = (id) => document.getElementById(id);
  const fmt = (n) => Math.round(n).toLocaleString("en-US");
  const usd = (n) => "$" + fmt(n);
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
      let booked = 0, miss = 0, rev = 0;
      keys.forEach((key) => { const p = P[key]; booked += p.booked[i]; miss += p.miss[i]; rev += (p.booked[i] - p.miss[i]) * p.avg; });
      return { i, week: w, booked, miss, kept: booked - miss, rev };
    });
  }
  function before() { // the six weeks before reminder texts, for the same people
    const keys = who === "all" ? Object.keys(P) : [who];
    let b = 0, m = 0;
    for (let i = 0; i < REMINDERS; i++) keys.forEach((k) => { b += P[k].booked[i]; m += P[k].miss[i]; });
    return pct(m, b);
  }
  function byDay(rows) { // largest remainder, so the five days add up to the total
    const total = rows.reduce((s, r) => s + r.miss, 0);
    const raw = DAYW.map((w) => w * total), out = raw.map(Math.floor);
    let left = total - out.reduce((a, b) => a + b, 0);
    raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0) { out[i]++; left--; } });
    return out;
  }

  function showTip(html, x, y) {
    tip.innerHTML = html; tip.hidden = false;
    const r = tip.getBoundingClientRect();
    let left = x + 14, top = y - r.height - 12;
    if (left + r.width > innerWidth - 8) left = x - r.width - 14;
    if (top < 8) top = y + 16;
    tip.style.left = Math.max(8, left) + "px"; tip.style.top = top + "px";
  }
  function hideTip() { tip.hidden = true; }
  function hook(g, html) {
    const hit = g.querySelector(".hit");
    const on = (e) => { g.classList.add("is-hover"); const b = hit.getBoundingClientRect(); showTip(html, e && e.clientX != null ? e.clientX : b.left + b.width / 2, e && e.clientY != null ? e.clientY : b.top + 40); };
    const off = () => { g.classList.remove("is-hover"); hideTip(); };
    hit.addEventListener("pointermove", on); hit.addEventListener("pointerleave", off);
    hit.addEventListener("focus", () => on()); hit.addEventListener("blur", off);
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
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "Kept and missed appointments each week. The table below has the numbers." }, box);
    const pw = W - m.l - m.r, ph = H - m.t - m.b;
    const top = Math.max(...rows.map((r) => r.booked)), step = niceStep(top), max = Math.ceil(top / step) * step;
    const y = (v) => m.t + ph - (v / max) * ph;
    const grid = el("g", { class: "grid" }, svg);
    for (let v = 0; v <= max; v += step) { el("line", { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v) }, grid); el("text", { x: m.l - 8, y: y(v) + 4, "text-anchor": "end" }, svg).textContent = fmt(v); }
    const band = pw / rows.length, bw = Math.min(40, band * 0.62), every = band < 46 ? 2 : 1;
    rows.forEach((r, k) => {
      const x0 = m.l + k * band, x = x0 + (band - bw) / 2;
      const g = el("g", { class: "bar" }, svg);
      el("rect", { class: "hl", x: x0, y: m.t, width: band, height: ph, fill: "transparent" }, g);
      const keptTop = y(r.kept), missTop = y(r.booked);
      el("rect", { x, y: keptTop, width: bw, height: m.t + ph - keptTop, fill: KEPT }, g);
      el("path", { d: topRounded(x, missTop, bw, Math.max(0, keptTop - missTop - 2), 4), fill: MISS }, g);
      if (k % every === 0 || k === rows.length - 1 && every === 1) el("text", { x: x0 + band / 2, y: H - 6, "text-anchor": "middle" }, svg).textContent = r.week;
      const hit = el("rect", { class: "hit", x: x0, y: m.t - 20, width: band, height: ph + 20, tabindex: 0, role: "img",
        "aria-label": `Week of ${r.week}: ${r.kept} kept, ${r.miss} no-shows` }, g);
      hook(g, `<b>Week of ${r.week}</b><i style="background:${KEPT}"></i>Kept: ${r.kept}<br><i style="background:${MISS}"></i>No-shows: ${r.miss} (${pct(r.miss, r.booked)})<br>Collected: ${usd(r.rev)}`);
    });
    const at = rows.findIndex((r) => r.i === REMINDERS);
    if (at > 0) {
      const xl = m.l + at * band;
      el("line", { class: "note-line", x1: xl, x2: xl, y1: m.t - 18, y2: m.t + ph }, svg);
      el("text", { class: "note-text", x: xl + 6, y: m.t - 10 }, svg).textContent = "Reminder texts start";
    } else if (at === 0) {
      el("text", { class: "note-text", x: m.l, y: m.t - 10 }, svg).textContent = "All weeks after reminder texts started";
    }
  }

  function drawDays(counts) {
    const box = $("db-days"); box.innerHTML = "";
    const W = box.clientWidth, H = box.clientHeight, m = { l: 4, r: 4, t: 26, b: 26 };
    const svg = el("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": "No-shows by day of the week: " + DAYNAMES.map((d, i) => d + " " + counts[i]).join(", ") }, box);
    const pw = W - m.l - m.r, ph = H - m.t - m.b, max = Math.max(1, ...counts);
    const band = pw / 5, bw = Math.min(36, band * 0.56), total = counts.reduce((a, b) => a + b, 0);
    el("line", { x1: m.l, x2: W - m.r, y1: m.t + ph, y2: m.t + ph, stroke: "rgb(21 60 50 / .18)" }, svg);
    counts.forEach((c, i) => {
      const x0 = m.l + i * band, x = x0 + (band - bw) / 2, h = (c / max) * ph;
      const g = el("g", { class: "bar" }, svg);
      el("rect", { class: "hl", x: x0, y: m.t, width: band, height: ph, fill: "transparent" }, g);
      if (h > 0) el("path", { d: topRounded(x, m.t + ph - h, bw, h, 4), fill: MISS }, g);
      el("text", { class: "val", x: x0 + band / 2, y: m.t + ph - h - 7, "text-anchor": "middle" }, g).textContent = c;
      el("text", { x: x0 + band / 2, y: H - 6, "text-anchor": "middle" }, svg).textContent = DAYS[i];
      el("rect", { class: "hit", x: x0, y: m.t - 20, width: band, height: ph + 20, tabindex: 0, role: "img", "aria-label": `${DAYNAMES[i]}: ${c} no-shows` }, g);
      hook(g, `<b>${DAYNAMES[i]}s</b>${c} no-shows<br>${pct(c, total)} of all no-shows`);
    });
  }

  function render() {
    const rows = series();
    const booked = rows.reduce((s, r) => s + r.booked, 0), miss = rows.reduce((s, r) => s + r.miss, 0);
    const kept = booked - miss, rev = rows.reduce((s, r) => s + r.rev, 0);
    const days = byDay(rows), top = days.indexOf(Math.max(...days));
    $("db-tiles").innerHTML =
      `<div class="db__tile"><p>Appointments kept</p><p class="v">${fmt(kept)}</p><p class="d">of ${fmt(booked)} booked</p></div>` +
      `<div class="db__tile"><p>No-show rate</p><p class="v">${pct(miss, booked)}</p><p class="d">It was <b>${before()}</b> in the 6 weeks before reminder texts</p></div>` +
      `<div class="db__tile"><p>Collected</p><p class="v">${usd(rev)}</p><p class="d">over ${weeks} weeks</p></div>` +
      `<div class="db__tile"><p>Most no-shows</p><p class="v">${DAYNAMES[top]}</p><p class="d">${days[top]} of ${miss} no-shows</p></div>`;
    drawWeeks(rows);
    drawDays(days);
    let t = '<caption class="sr-only">Weekly numbers</caption><thead><tr><th scope="col">Week of</th><th class="num" scope="col">Booked</th><th class="num" scope="col">Kept</th><th class="num" scope="col">No-shows</th><th class="num" scope="col">No-show rate</th><th class="num" scope="col">Collected</th></tr></thead><tbody>';
    rows.forEach((r) => (t += `<tr><td>${r.week}${r.i === REMINDERS ? " (reminders start)" : ""}</td><td class="num">${r.booked}</td><td class="num">${r.kept}</td><td class="num">${r.miss}</td><td class="num">${pct(r.miss, r.booked)}</td><td class="num">${usd(r.rev)}</td></tr>`));
    $("db-table").innerHTML = t + "</tbody>";
  }

  $("db-who").addEventListener("change", (e) => { who = e.target.value; render(); });
  document.querySelectorAll("[data-weeks]").forEach((b) => b.addEventListener("click", () => {
    weeks = +b.dataset.weeks;
    document.querySelectorAll("[data-weeks]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    render();
  }));
  let raf; new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(render); }).observe($("db-weeks"));
  addEventListener("scroll", hideTip, { passive: true });
  render();
})();
