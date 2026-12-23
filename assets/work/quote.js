/* Work sample: job notes beside the draft quote they become. Three ready-made examples, worked out ahead of time.
   No AI runs here and nothing is sent anywhere. I made up the business, jobs and prices. */
(function () {
  const RATE = { wall: 1.6, ceiling: 1.1, door: 85, trim: 2.25, patch: 45 }, PREP = 0.15;
  // Each item: what, detail, quantity (square feet, feet or a count), rate
  const EXAMPLES = [
    {
      job: 1042, when: "Wants the work done before Mar 20",
      notes: "Job 1042, wants it done before Mar 20\nliving room 14x16, 9 ft ceilings, walls and ceiling\nhallway 4x20 walls only\n3 doors\npatch 2 holes in living room\ntrim in kitchen maybe? ask her\ncolor tbd, she likes sage",
      items: [
        ["Living room walls", "2 coats, 14 x 16 ft room, 9 ft high: 540 sq ft", 540, "wall"],
        ["Living room ceiling", "2 coats, 224 sq ft", 224, "ceiling"],
        ["3 doors", "Both sides", 3, "door"],
        ["2 drywall patches", "Fill, sand and prime, living room", 2, "patch"]
      ],
      checks: [
        "Hallway walls: no ceiling height in the notes. They're left off the quote until you add it.",
        "\"trim in kitchen maybe? ask her\". Trim is left off the quote until you confirm.",
        "Color isn't chosen yet: \"color tbd, she likes sage\""
      ]
    },
    {
      job: 1043,
      notes: "Job 1043 - bedroom 12x12 walls + ceiling, 8ft\n2nd bedroom 10x11 walls only, 8ft\nbaseboards both bedrooms\n1 door\ncloset shelves too?",
      items: [
        ["Bedroom walls", "2 coats, 12 x 12 ft room, 8 ft high: 384 sq ft", 384, "wall"],
        ["Bedroom ceiling", "2 coats, 144 sq ft", 144, "ceiling"],
        ["2nd bedroom walls", "2 coats, 10 x 11 ft room, 8 ft high: 336 sq ft", 336, "wall"],
        ["Baseboards", "Bedroom and 2nd bedroom: 90 ft", 90, "trim"],
        ["Door", "Both sides", 1, "door"]
      ],
      checks: ["\"closet shelves too?\". Shelves are left off the quote until you confirm."]
    },
    {
      job: 1044, when: "Wants the quote by Friday", other: "office over garage",
      notes: "Job 1044, office over garage\noffice 11 x 13 walls, 8 ft, ceiling has water stain, check first\npatch 3 small holes\ncloset door + frame\nwants quote by fri",
      items: [
        ["Office walls", "2 coats, 11 x 13 ft room, 8 ft high: 384 sq ft", 384, "wall"],
        ["3 drywall patches", "Fill, sand and prime", 3, "patch"],
        ["Door", "Both sides and frame, closet", 1, "door"]
      ],
      checks: [
        "Office: \"ceiling has water stain, check first\". The ceiling is left off the quote until you check."
      ]
    }
  ];

  const notes = document.getElementById("qt-notes"), out = document.getElementById("qt-out"), status = document.getElementById("qt-status");
  const buttons = document.querySelectorAll("[data-preset]");
  const money = (n) => "$" + n.toLocaleString("en-US");
  const row = (label, amount, cls = "") => `<tr${cls}><td>${label}</td><td class="amt">${money(amount)}</td></tr>`;

  function show(n) {
    const q = EXAMPLES[n];
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(+b.dataset.preset === n)));
    notes.textContent = q.notes;
    status.textContent = "Not sent";
    const lines = q.items.map(([what, detail, qty, rate]) => ({ what, detail, amount: Math.round(qty * RATE[rate]) })); // whole dollars, so the lines add up
    const labor = lines.reduce((sum, l) => sum + l.amount, 0), prep = Math.round(labor * PREP);
    out.innerHTML =
      `<div class="qt__head"><div><p class="qt__biz">Tern &amp; Ladder Painting</p><p class="qt__meta">A made-up business for this sample</p></div>
        <div class="qt__meta"><strong>Quote for job ${q.job}</strong><br>Customer name and address get added after you check.<br>March 12, 2026${q.when ? "<br>" + q.when : ""}</div></div>
      <table><thead><tr><th scope="col">Work</th><th class="amt" scope="col">Price</th></tr></thead>
        <tbody>${lines.map((l) => row(`${l.what}<span class="sub">${l.detail}</span>`, l.amount)).join("")}</tbody>
        <tfoot>${row("Labor", labor)}${row("Prep, materials and cleanup (15%)", prep)}${row("Total", labor + prep, ' class="total"')}</tfoot></table>
      ${q.other ? `<p class="qt__meta" style="margin-top:var(--s-4)"><strong>Other notes:</strong> ${q.other}</p>` : ""}
      <div class="qt__check"><strong>Check these before it goes out (${q.checks.length})</strong><ul>${q.checks.map((c) => `<li>${c}</li>`).join("")}</ul></div>
      <div class="qt__send"><label class="ws-check"><input type="checkbox" id="qt-read"> I've read this quote and it's right</label>
        <button type="button" class="btn btn--secondary" id="qt-send" disabled>Approve</button></div>`;
    const ok = document.getElementById("qt-read"), send = document.getElementById("qt-send");
    ok.addEventListener("change", () => { send.disabled = !ok.checked; });
    send.addEventListener("click", () => {
      status.textContent = "Approved";
      send.disabled = true; ok.disabled = true;
      send.textContent = "Approved";
      send.insertAdjacentHTML("afterend", '<span class="qt__timer">In the real tool, this is when it would be sent. This demo doesn\'t send anything.</span>');
    });
  }

  buttons.forEach((b) => b.addEventListener("click", () => show(+b.dataset.preset)));
  show(0);
})();
