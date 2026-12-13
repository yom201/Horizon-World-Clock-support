"use strict";

(() => {
  const input = document.querySelector("#city-filter");
  const result = document.querySelector("#match-count");
  const groups = [...document.querySelectorAll(".country")].map(section => {
    const name = section.querySelector("h2").textContent;
    const rows = [...section.querySelectorAll("a")].map(link => {
      const key = link.hash.slice("#cities=".length);
      const p = placesByKey.get(key);
      const terms = p ? [p[0], p[1], p[2], name, p[3]].map(normalize) : [normalize(link.textContent), normalize(name)];
      return {link, p, terms, node: link.querySelector(".local-time")};
    });
    return {section, rows};
  });
  const formats = new Map();
  const cells = new Map();
  const visible = new Set();
  function refresh() {
    const t = Date.now();
    const values = new Map();
    for (const link of visible) {
      const row = cells.get(link);
      if (!row?.p || link.hidden) continue;
      const zone = row.p[3];
      try {
        if (!formats.has(zone)) formats.set(zone, makeCity(row.p));
        if (!values.has(zone)) {
          const city = formats.get(zone);
          values.set(zone, {label: city.clock.format(t) + " · " + city.date.format(t), iso: civilDate(city,t) + "T" + city.clock.format(t)});
        }
        const value = values.get(zone);
        row.node.setAttribute("datetime", value.iso);
        row.node.textContent = value.label;
      } catch { row.node.textContent = "—"; }
    }
  }
  const watch = "IntersectionObserver" in window ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visible.add(entry.target);
      else visible.delete(entry.target);
    }
    refresh();
  }, {rootMargin:"260px 0px"}) : null;
  for (const {rows} of groups) for (const row of rows) {
    cells.set(row.link,row);
    if (watch) watch.observe(row.link);
    else visible.add(row.link);
  }
  function filter() {
    const term = normalize(input.value);
    document.querySelector(".jump").hidden = Boolean(term);
    let count = 0;
    for (const {section, rows} of groups) {
      let shown = 0;
      for (const {link, terms} of rows) {
        link.hidden = !terms.some(t => t.includes(term));
        if (!link.hidden) shown++;
      }
      section.hidden = !shown;
      count += shown;
    }
    result.textContent = count ? (ja ? count + "件" : count + (count === 1 ? " place" : " places")) :
      (ja ? "見つかりません。別の都市名や国名で検索してください。" : "No matches. Try a different city or country.");
    refresh();
  }
  input.disabled = false;
  input.addEventListener("input", filter);
  filter();
  function tick() {
    if (!document.hidden) refresh();
    setTimeout(tick, minute - Date.now() % minute + 25);
  }
  tick();
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
})();
