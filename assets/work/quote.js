/* Work sample: job notes into a draft quote. A small rule-based reader that runs in the browser;
   nothing typed here leaves the page. I made up the business, customers and prices. */
(function () {
  const RATE = { wall: 1.6, ceiling: 1.1, door: 85, trim: 2.25, patch: 45, prep: 0.15 };
  const PRESETS = [
    "Job 1042, wants it done before Mar 20\nliving room 14x16, 9 ft ceilings, walls and ceiling\nhallway 4x20 walls only\n3 doors\npatch 2 holes in living room\ntrim in kitchen maybe? ask her\ncolor tbd, she likes sage",
    "Job 1043 - bedroom 12x12 walls + ceiling\n2nd bedroom 10x11 walls only, 8ft\nbaseboards both bedrooms\n1 door",
    "Job 1044, office over garage\noffice 11 x 13 walls, ceiling has water stain, check first\npatch 3 small holes\ncloset door + frame\nwants quote by fri"
  ];
  const WORDS = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  const DAYS = { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" };
  const num = (s) => (s == null ? null : /^\d/.test(s) ? parseFloat(s) : WORDS[s.toLowerCase()] ?? null);
  const money = (n) => "$" + Math.round(n).toLocaleString("en-US");
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const title = (s) => s.toLowerCase().replace(/(^|[\s.'-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
  const esc = (s) => s.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const UNSURE = /\?|\bmaybe\b|\btbd\b|\bask\b|\bcheck\b|\bnot sure\b/i;

  function read(text) {
    const q = { job: null, customer: null, when: null, rooms: [], items: [], checks: [], notes: [] };
    let lines = text.split(/\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return q;

    // The first line can start with a job reference or a customer name.
    const first = lines[0];
    const cut = first.search(/\s[-–]\s|,/);
    const lead = (cut === -1 ? first : first.slice(0, cut)).trim();
    const job = first.match(/^job\s+(\d+)\b[\s,–-]*/i);
    if (job) {
      q.job = job[1];
      const rest = first.slice(job[0].length).trim();
      lines = rest ? [rest].concat(lines.slice(1)) : lines.slice(1);
    } else if (!/\d/.test(lead) && !/\b(room|bedroom|kitchen|hall|hallway|office|bath|door|patch|trim|wall|ceiling)s?\b/i.test(lead) && lead.split(/\s+/).length <= 5) {
      q.customer = title(lead.replace(/\b(called|wants|said|texted)\b.*$/i, "").trim());
      const rest = cut === -1 ? "" : first.slice(cut).replace(/^\s*[-–,]\s*/, "").trim();
      lines = rest ? [rest].concat(lines.slice(1)) : lines.slice(1);
    }

    lines.forEach((line) => {
      let used = false;
      const low = line.toLowerCase();

      // when they want it
      const by = low.match(/\b(before|by)\s+([a-z]{3,9}\.?\s*\d{1,2}|mon|tue|wed|thu|fri|sat|sun)[a-z]*\b/);
      if (by) {
        const d = DAYS[by[2]] || cap(by[2]);
        q.when = /quote/.test(low) ? "Wants the quote by " + d : "Wants the work done " + by[1] + " " + d;
        used = true;
      }

      // a room: length x width
      const dim = line.match(/(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)/i);
      if (dim) {
        const L = parseFloat(dim[1]), W = parseFloat(dim[2]);
        const hm = low.match(/(\d+(?:\.\d+)?)\s*(?:ft|foot|feet|')/);
        const H = hm ? parseFloat(hm[1]) : 8;
        const name = cap(line.slice(0, dim.index).replace(/[,:-]+\s*$/, "").trim() || "Room");
        const room = { name, L, W, H };
        q.rooms.push(room);
        const wantsCeiling = /(\+|&|\band\b)\s*ceilings?\b/.test(low) || /\bceilings?\s*(\+|&|\band\b)\s*walls?/.test(low);
        const wall = 2 * (L + W) * H;
        q.items.push({ what: name + " walls", detail: "2 coats, " + L + " x " + W + " ft room, " + H + " ft high: " + Math.round(wall) + " sq ft", amt: wall * RATE.wall });
        if (wantsCeiling) q.items.push({ what: name + " ceiling", detail: "2 coats, " + Math.round(L * W) + " sq ft", amt: L * W * RATE.ceiling });
        if (!hm) q.checks.push(name + ": no ceiling height in the notes, so I used 8 ft.");
        if (/ceiling/.test(low) && !wantsCeiling) q.checks.push(name + ': "' + line.slice(line.toLowerCase().indexOf("ceiling")).replace(/[.,]$/, "") + '". The ceiling is left off the quote until you check.');
        used = true;
      }

      // doors
      const dm = low.match(/\b(\d+|a|an|one|two|three|four|five|six)?\s*(?:closet\s+|interior\s+|front\s+)?doors?\b/);
      if (dm && !dim) {
        const n = num(dm[1]) || 1;
        q.items.push({ what: n === 1 ? "Door" : n + " doors", detail: "Both sides" + (/frame/.test(low) ? " and frame" : "") + (/closet/.test(low) ? ", closet" : ""), amt: n * RATE.door });
        used = true;
      }

      // drywall patches
      const pm = low.match(/\bpatch(?:es)?\s+(\d+|a|one|two|three|four|five|six)?\s*(?:small\s+|big\s+)?(?:holes?|spots?|patches)?/);
      if (pm) {
        const n = num(pm[1]) || 1;
        const where = low.match(/\bin (?:the )?([a-z ]+)$/);
        q.items.push({ what: n === 1 ? "Drywall patch" : n + " drywall patches", detail: "Fill, sand and prime" + (where ? ", " + where[1] : ""), amt: n * RATE.patch });
        used = true;
      }

      // trim and baseboards
      if (/\b(trim|baseboards?)\b/.test(low)) {
        if (UNSURE.test(low)) {
          q.checks.push('"' + line + '". Trim is left off the quote until you confirm.');
        } else {
          let picked = q.rooms.filter((r) => low.includes(r.name.toLowerCase().replace(/^\d+(st|nd|rd|th)\s+/, "")));
          if (/\b(all|both|every)\b/.test(low) && !picked.length) picked = q.rooms;
          if (/\bboth\b/.test(low)) {
            const word = low.match(/both\s+([a-z]+?)s?\b/);
            if (word) picked = q.rooms.filter((r) => r.name.toLowerCase().includes(word[1]));
          }
          if (picked.length) {
            const ft = picked.reduce((s, r) => s + 2 * (r.L + r.W), 0);
            q.items.push({ what: /baseboard/.test(low) ? "Baseboards" : "Trim", detail: picked.map((r) => r.name).join(" and ") + ": " + ft + " ft", amt: ft * RATE.trim });
          } else {
            q.checks.push('"' + line + '". I couldn\'t tell which rooms, so trim is left off.');
          }
        }
        used = true;
      }

      // colour
      if (/\bcolou?rs?\b/.test(low)) {
        q.checks.push(UNSURE.test(low) ? "Color isn't chosen yet: \"" + line + '"' : "Color: " + line);
        used = true;
      }

      // anything else unsure that nothing above handled
      if (!used && UNSURE.test(low)) { q.checks.push('"' + line + '"'); used = true; }
      if (!used) q.notes.push(line);
    });

    if (!q.customer && !q.job) q.checks.unshift("No customer name in the notes.");
    return q;
  }

  const notes = document.getElementById("qt-notes");
  const out = document.getElementById("qt-out");
  const status = document.getElementById("qt-status");
  const panel = out.closest(".qt__out");
  const presets = document.querySelectorAll("[data-preset]");
  let statusTimer;

  function show() {
    clearTimeout(statusTimer);
    panel.classList.remove("is-updated");
    const q = read(notes.value);
    status.textContent = "Not sent";
    if (!q.items.length) {
      out.innerHTML = '<p class="qt__empty">I couldn\'t find anything to price in those notes. Try a room with its size, like "kitchen 10x12 walls + ceiling", or pick one of the examples.</p>' +
        (q.checks.length ? '<div class="qt__check"><strong>To check</strong><ul>' + q.checks.map((c) => "<li>" + esc(c) + "</li>").join("") + "</ul></div>" : "");
      return;
    }
    const labor = q.items.reduce((s, i) => s + i.amt, 0);
    const prep = labor * RATE.prep;
    const today = "March 12, 2026"; // A fixed date for this made-up quote.
    let h = '<div class="qt__head"><div><p class="qt__biz">Tern &amp; Ladder Painting</p><p class="qt__meta">A made-up business for this sample</p></div>' +
      '<div class="qt__meta"><strong>Quote for ' + esc(q.job ? "job " + q.job : q.customer || "(name missing)") + "</strong><br>" + (q.job ? "Customer name and address get added after you check.<br>" : "") + today + (q.when ? "<br>" + esc(q.when) : "") + "</div></div>";
    h += '<table><thead><tr><th scope="col">Work</th><th class="amt" scope="col">Price</th></tr></thead><tbody>';
    q.items.forEach((i) => (h += "<tr><td>" + esc(i.what) + '<span class="sub">' + esc(i.detail) + '</span></td><td class="amt">' + money(i.amt) + "</td></tr>"));
    h += "</tbody><tfoot>";
    h += '<tr><td>Labor</td><td class="amt">' + money(labor) + "</td></tr>";
    h += '<tr><td>Prep, materials and cleanup (15%)</td><td class="amt">' + money(prep) + "</td></tr>";
    h += '<tr class="total"><td>Total</td><td class="amt">' + money(labor + prep) + "</td></tr></tfoot></table>";
    if (q.notes.length) h += '<p class="qt__meta" style="margin-top:var(--s-4)"><strong>Other notes:</strong> ' + q.notes.map(esc).join("; ") + "</p>";
    h += q.checks.length
      ? '<div class="qt__check"><strong>Check these before it goes out (' + q.checks.length + ")</strong><ul>" + q.checks.map((c) => "<li>" + esc(c) + "</li>").join("") + "</ul></div>"
      : '<div class="qt__ok">Nothing unclear in these notes. Still worth a read before it goes out.</div>';
    h += '<div class="qt__send"><label class="ws-check"><input type="checkbox" id="qt-read"> I\'ve read this quote and it\'s right</label>' +
      '<button type="button" class="btn btn--secondary" id="qt-send" disabled>Approve</button></div>';
    out.innerHTML = h;
    const ok = document.getElementById("qt-read"), send = document.getElementById("qt-send");
    ok.addEventListener("change", () => { send.disabled = !ok.checked; });
    send.addEventListener("click", () => {
      clearTimeout(statusTimer);
      status.textContent = "Approved";
      send.disabled = true; ok.disabled = true;
      send.textContent = "Approved";
      send.insertAdjacentHTML("afterend", '<span class="qt__timer">In the real tool, this is when it would be sent. This demo doesn\'t send anything.</span>');
    });
  }

  presets.forEach((b) =>
    b.addEventListener("click", () => {
      notes.value = PRESETS[+b.dataset.preset];
      presets.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      show();
    })
  );
  notes.addEventListener("input", () => presets.forEach((x) => x.setAttribute("aria-pressed", "false")));
  document.getElementById("qt-go").addEventListener("click", () => {
    show();
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    status.textContent = "Updated";
    statusTimer = setTimeout(() => { status.textContent = "Not sent"; }, 2000);
    if (!reducedMotion) {
      // Flush the removed class so repeated clicks restart the feedback.
      void panel.offsetWidth;
      panel.classList.add("is-updated");
    }
    const header = document.querySelector(".nav");
    const offset = (header ? header.getBoundingClientRect().bottom : 70) + 12;
    const top = panel.getBoundingClientRect().top;
    if (top < offset || top >= window.innerHeight) {
      window.scrollTo({ top: window.scrollY + top - offset, behavior: reducedMotion ? "instant" : "smooth" });
    }
  });
  notes.value = PRESETS[0];
  show();
})();
