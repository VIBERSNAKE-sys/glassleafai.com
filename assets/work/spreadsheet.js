/* Work sample: the customer list, before and after. I made up all the data. */
(function () {
  const cols = ["Customer", "Phone", "Town", "Last visit", "Job", "Notes"];

  // bad: the cells with a problem; dup: this row is a copy of another
  const before = [
    { c: ["Dana Ross", "(314) 555-0142", "St. Louis", "3/4/24", "Water heater", ""], bad: [2, 3] },
    { c: ["ross, dana", "314.555.0142", "st louis", "March 4 2024", "water heatr", ""], bad: [0, 1, 2, 3, 4], dup: "Same as row 1" },
    { c: ["Marcus Webb", "5550187", "Kirkwood", "2024-06-11", "Drain clean", ""], bad: [1, 4] },
    { c: ["Priya Shah", "(314)555-0110", "STL", "11/02/2023", "Sump pump", "call b4 noon"], bad: [1, 2, 3] },
    { c: ["MARCUS WEBB", "314-555-0187", "Kirkwood MO", "6/11/2024", "drain cleaning", ""], bad: [0, 2, 3], dup: "Same as row 3" },
    { c: ["Lena Ortiz", "call b4 noon??", "Webster Grvs", "1/15/24", "Toilet repair", ""], bad: [1, 2, 3] },
    { c: ["Tom & Jo Fenn", "(314) 555-0163", "", "2/30/2024", "Water heater", "new tank 2022"], bad: [2, 3] },
    { c: ["Sam Iqbal", "314 555 0129", "St. Louis", "08-21-2024", "Leak repair", ""], bad: [1, 2, 3] },
    { c: ["S. Iqbal", "(314) 555-0129", "Saint Louis", "Aug 21", "leak", ""], bad: [0, 2, 3, 4], maybe: "Same person as row 8?" },
    { c: ["Grace Holloway", "(314) 555-0151", "Maplewood", "10/9/24", "Gas line", "dog in yard"], bad: [3] },
    { c: ["grace holloway ", "3145550151", "maplewood", "2024-10-09", "Gas Line", ""], bad: [0, 1, 2, 4], dup: "Same as row 10" },
    { c: ["Ben Adeyemi", "(314) 555-0174", "Webster Groves", "12/1/23", "Water Heater", "quote sent, no reply"], bad: [3, 4] }
  ];

  // fixed: cells I changed; flag: cells a person should check; status: [kind, words]
  const after = [
    { c: ["Ben Adeyemi", "(314) 555-0174", "Webster Groves", "2023-12-01", "Water heater", "Quote sent, no reply"], fixed: [3, 4, 5], status: ["ok", "Tidied"] },
    { c: ["Dana Ross", "(314) 555-0142", "St. Louis", "2024-03-04", "Water heater", ""], fixed: [3], status: ["ok", "Rows 1 and 2 merged, town checked"] },
    { c: ["Grace Holloway", "(314) 555-0151", "Maplewood", "2024-10-09", "Gas line", "Dog in yard"], fixed: [3, 5], status: ["ok", "Rows 10 and 11 merged"] },
    { c: ["Lena Ortiz", "Missing", "Webster Groves", "2024-01-15", "Toilet repair", "Call before noon"], fixed: [2, 3, 5], flag: [1], status: ["flag", "Check: no phone number"] },
    { c: ["Marcus Webb", "(314) 555-0187", "Kirkwood", "2024-06-11", "Drain cleaning", ""], fixed: [1, 4], status: ["ok", "Rows 3 and 5 merged"] },
    { c: ["Priya Shah", "(314) 555-0110", "St. Louis", "2023-11-02", "Sump pump", "Call before noon"], fixed: [1, 2, 3, 5], status: ["ok", "Tidied, town checked"] },
    { c: ["Sam Iqbal", "(314) 555-0129", "St. Louis", "2024-08-21", "Leak repair", ""], fixed: [1, 3], status: ["flag", "Same phone as S. Iqbal. Check: same person? Town checked"] },
    { c: ["S. Iqbal", "(314) 555-0129", "St. Louis", "Aug 21, year unclear", "Leak repair", ""], fixed: [2, 4], flag: [3], status: ["flag", "Same phone as Sam Iqbal. Check: same person? Town checked"] },
    { c: ["Tom & Jo Fenn", "(314) 555-0163", "Missing", "Feb 2024, day unclear", "Water heater", "New tank in 2022"], fixed: [5], flag: [2, 3], status: ["flag", "Check: no town, Feb 30 isn't a date"] }
  ];

  const table = document.getElementById("ws-table");
  const count = document.getElementById("ws-count");
  const file = document.getElementById("ws-file");
  const legend = document.getElementById("ws-legend");
  const marks = document.getElementById("ws-marks");
  const buttons = document.querySelectorAll(".seg [data-view]");
  let view = "before";

  const esc = (s) => s.replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const show = (s) => (s.trim() === "" ? "" : esc(s)).replace(/ $/, "&middot;");

  function render() {
    const on = marks.checked;
    let h = "<caption class=\"sr-only\">" + (view === "before" ? "The customer list before cleaning, 12 rows" : "The customer list after cleaning, 9 rows shown of 1,087") + "</caption><thead><tr><th class=\"rownum\" scope=\"col\">#</th>";
    cols.forEach((c) => (h += "<th scope=\"col\">" + c + "</th>"));
    h += "<th scope=\"col\">" + (view === "before" ? "Problem" : "Status") + "</th></tr></thead><tbody>";
    const rows = view === "before" ? before : after;
    rows.forEach((r, i) => {
      const dup = view === "before" && on && r.dup;
      h += "<tr" + (dup ? " class=\"dup\"" : "") + "><td class=\"rownum\">" + (i + 1) + "</td>";
      r.c.forEach((v, j) => {
        let cls = "";
        if (on && view === "before" && r.bad && r.bad.includes(j)) cls = "bad";
        if (on && view === "after" && r.fixed && r.fixed.includes(j)) cls = "fixed";
        if (on && view === "after" && r.flag && r.flag.includes(j)) cls = "flag";
        const mono = j === 1 || j === 3 ? " mono" : "";
        h += "<td class=\"" + (cls + mono).trim() + "\">" + show(v) + "</td>";
      });
      let note = "";
      if (view === "before") {
        if (r.dup) note = "<span class=\"ws-pill ws-pill--dup\">" + r.dup + "</span>";
        else if (r.maybe) note = "<span class=\"ws-pill ws-pill--flag\">" + r.maybe + "</span>";
        else if (r.bad.length) note = "<span class=\"ws-pill ws-pill--flag\">" + r.bad.length + (r.bad.length === 1 ? " cell" : " cells") + " to fix</span>";
      } else {
        note = "<span class=\"ws-pill ws-pill--" + (r.status[0] === "ok" ? "ok" : "flag") + "\">" + r.status[1] + "</span>";
      }
      h += "<td>" + (on ? note : "") + "</td></tr>";
    });
    table.innerHTML = h + "</tbody>";
    file.innerHTML = view === "before" ? "<strong>customers_FINAL_v3.xlsx</strong>" : "<strong>Customers (clean).xlsx</strong>";
    count.textContent = view === "before" ? "12 rows shown of 1,240" : "9 rows shown of 1,087";
    legend.innerHTML = !on ? "" : view === "before"
      ? "<span><i style=\"background:#fdf0ef;box-shadow:inset 0 0 0 1px #e9c4c0\"></i>A cell with a problem</span><span><i style=\"background:#fff;box-shadow:inset 0 0 0 1px #c9908a\"></i>Crossed out: a copy of another row</span>"
      : "<span><i style=\"background:#e6f3ee;box-shadow:inset 0 0 0 1px #b9dccd\"></i>Changed by me</span><span><i style=\"background:#fbf1d9;box-shadow:inset 0 0 0 1px #ecd59c\"></i>Left for a person to check</span>";
  }

  buttons.forEach((b) =>
    b.addEventListener("click", () => {
      view = b.dataset.view;
      buttons.forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      render();
    })
  );
  marks.addEventListener("change", render);
  render();
})();
