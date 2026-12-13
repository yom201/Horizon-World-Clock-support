"use strict";

// A wall time can have zero, one or two UTC instants. Round-trip each candidate
// through the source zone instead of assuming a 24-hour day or a one-hour shift.
function nearbyOffsets(city, midnight) {
  const offsets = new Set();
  for (let h = -36; h <= 60; h += 6) offsets.add(offsetMinutes(city, midnight + h * hour));
  return Array.from(offsets);
}
function possibleTimes(city, wall, offsets) {
  return offsets.map(o => wall - o * minute)
    .filter(t => t + offsetMinutes(city, t) * minute === wall)
    .sort((a, b) => a - b);
}
function describe(city, instant) {
  const offset = offsetMinutes(city, instant);
  const wall = instant + offset * minute;
  const date = isoDay(wall);
  const hours = (wall - utcStart(wall)) / hour;
  return {date, time: city.clock.format(instant), zone: utcLabel(offset), offset, work: hours >= 9 && hours < 17};
}
function buildSchedule(source, target, midnight, mins) {
  const offsets = nearbyOffsets(source, midnight);
  const schedule = [];
  for (let h = 0; h < 24; h++) {
    const wall = midnight + h * hour + mins * minute;
    const matches = possibleTimes(source, wall, offsets);
    if (!matches.length) schedule.push({missing: utcClock.format(wall)});
    for (const instant of matches) {
      schedule.push({instant, a: describe(source, instant), b: describe(target, instant)});
    }
  }
  return schedule;
}

(() => {
  const el = id => document.getElementById(id);
  const starting = (ja ? ["tokyo", "new-york"] : ["new-york", "london"]).map(key => placesByKey.get(key));
  const places = linkPlaces(2, starting);
  const buttons = [el("from-city"), el("to-city")];
  const dateField = el("from-date"), timeField = el("from-time");
  const dateText = new Intl.DateTimeFormat(locale, {weekday:"short", year:"numeric", month:"short", day:"numeric", timeZone:"UTC"});
  const longDate = day => dateText.format(new Date(day + "T00:00:00Z"));
  const tableBody = el("hours-body");
  const second = el("second-occurrence");
  const presets = document.querySelectorAll(".conversions a");
  let current = null;
  let source, target;
  const inRange = t => Number.isFinite(t) && t >= Date.UTC(2000,0,1) - day && t < Date.UTC(2100,0,1) + day;
  function setPair() {
    source = makeCity(places[0]);
    target = makeCity(places[1]);
    buttons.forEach((button, index) => {
      const name = cityName(places[index]);
      button.textContent = name;
      button.setAttribute("aria-label", ja ? name + "を変更" : "Change " + name);
    });
    el("from-label").textContent = cityName(places[0]);
    el("to-label").textContent = cityName(places[1]);
    el("back-to-clocks").href = "./" + cityFragment(places);
  }
  function setInstant(t) {
    const d = describe(source, t);
    const wall = t + d.offset * minute;
    dateField.value = d.date;
    timeField.value = d.time;
    second.checked = possibleTimes(source, wall, nearbyOffsets(source, utcStart(wall))).indexOf(t) === 1;
    render();
  }
  function render() {
    current = null;
    el("copy-plan").disabled = true;
    el("swap").disabled = true;
    el("copy-feedback").textContent = "";
    el("result").hidden = true;
    el("repeat-option").hidden = true;
    el("schedule").hidden = true;
    tableBody.replaceChildren();
    const msg = el("time-message");
    msg.textContent = "";
    document.querySelector(".language").hash = cityFragment(places);
    if (!dateField.value || !dateField.validity.valid || !timeField.value || !timeField.validity.valid) {
      msg.textContent = ja ? "有効な日付と時刻を入力してください。" : "Enter a valid date and time.";
      return;
    }
    const midnight = Date.parse(dateField.value + "T00:00:00Z");
    const [h, m] = timeField.value.split(":").map(Number);
    const rows = buildSchedule(source, target, midnight, m);
    const hits = rows.filter(row => row.a && row.a.time === timeField.value.slice(0,5));
    el("repeat-option").hidden = hits.length < 2;
    if (hits.length < 2) second.checked = false;
    const chosen = hits[second.checked ? 1 : 0];
    if (chosen) {
      const {a, b, instant} = chosen;
      current = instant;
      el("swap").disabled = b.date < dateField.min || b.date > dateField.max;
      el("copy-plan").disabled = false;
      el("to-clock").textContent = b.time;
      el("to-date").textContent = longDate(b.date);
      el("from-zone").textContent = longDate(a.date) + " · " + a.zone;
      el("to-zone").textContent = b.zone + " · " + (ja ? "時差 " : "Difference ") + difference(b.offset - a.offset);
      el("result").hidden = false;
      document.querySelector(".language").hash = planHash();
    } else {
      el("from-zone").textContent = longDate(dateField.value);
      if (!rows.some(row => row.a)) {
        msg.textContent = ja ? "この都市には指定した日付がありません。別の日付を選んでください。" :
          "This date was skipped locally. Choose a different date.";
      } else msg.textContent = ja ? "時計が進むため、この現地時刻は存在しません。表から別の時刻を選んでください。" :
        "The clock jumps forward past this local time. Choose a different time in the table.";
    }
    let overlap = 0;
    const fragment = document.createDocumentFragment();
    for (const row of rows) {
      const tr = document.createElement("tr");
      const left = tr.insertCell(), right = tr.insertCell();
      if (row.missing) {
        left.textContent = row.missing;
        right.textContent = ja ? "該当時刻なし" : "Skipped locally";
        tr.className = "skipped";
      } else {
        const {a,b} = row;
        const pick = document.createElement("button");
        pick.type = "button";
        pick.textContent = a.time + " · " + a.zone;
        pick.addEventListener("click", () => {
          setInstant(row.instant);
          el("converter-title").focus();
        });
        left.append(pick);
        const days = (Date.parse(b.date) - Date.parse(a.date)) / day;
        const tag = days === 0 ? "" : " (" + (days > 0 ? "+" : "−") + Math.abs(days) + (ja ? "日" : Math.abs(days) === 1 ? " day" : " days") + ")";
        right.textContent = b.time + tag + " · " + b.zone;
        if (a.work && b.work) {
          overlap++;
          tr.classList.add("overlap");
          const mark = document.createElement("span");
          mark.textContent = ja ? " 両都市の勤務時間内" : " Both in work hours";
          mark.className = "visually-hidden";
          right.append(mark);
        }
        if (row === chosen) { tr.classList.add("chosen"); pick.setAttribute("aria-current","time"); }
      }
      fragment.append(tr);
    }
    el("work-note").textContent = overlap ? (ja ? "● は両都市で9時以上17時未満の時刻です。曜日や祝日は考慮していません。" :
      "A dot marks times from 09:00 up to 17:00 in both cities. Weekends and holidays are included.") :
      (ja ? "この表には両都市で9時以上17時未満になる時刻がありません。" : "No time shown falls between 09:00 and 17:00 in both cities.");
    el("schedule-date").textContent = cityName(places[0]) + " · " + longDate(dateField.value);
    tableBody.replaceChildren(fragment);
    el("schedule").hidden = false;
  }
  function planHash() { return cityFragment(places) + (current === null ? "" : "&at=" + Math.floor(current / minute)); }
  function loadPlan() {
    const saved = new URLSearchParams(location.hash.slice(1)).get("at");
    const when = saved && /^\d{7,9}$/.test(saved) ? Number(saved) * minute : NaN;
    places.splice(0,2,...linkPlaces(2, starting));
    setPair();
    const d = inRange(when) ? civilDate(source, when) : "";
    if (saved && !(d >= dateField.min && d <= dateField.max)) {
      document.querySelector(".link-warning").textContent = ja ?
        "指定日時を読み込めないため、現在時刻を表示しています。" :
        "The linked time is invalid. Showing the current time.";
    }
    setInstant(d >= dateField.min && d <= dateField.max ? when : Math.floor(Date.now()/minute)*minute);
  }
  bindPicker(buttons, places, (i, place) => {
    makeCity(place);
    places[i] = place;
    setPair();
    if (i === 0) second.checked = false;
    render();
  });
  [dateField, timeField].forEach(field => field.addEventListener("input", () => {
    second.checked = false;
    el("from-zone").textContent = "";
    render();
  }));
  second.addEventListener("change", render);
  el("now").addEventListener("click", () => setInstant(Math.floor(Date.now()/minute)*minute));
  el("swap").addEventListener("click", () => {
    if (current === null) return;
    places.reverse();
    setPair();
    setInstant(current);
  });
  el("copy-plan").addEventListener("click", async () => {
    if (current === null) return;
    const url = new URL(location.pathname, location.origin);
    url.hash = planHash();
    try {
      await navigator.clipboard.writeText(url.href);
      el("copy-feedback").textContent = ja ? "リンクをコピーしました" : "Link copied";
    } catch {
      const input = document.createElement("input");
      input.readOnly = true;
      input.value = url.href;
      input.setAttribute("aria-label", ja ? "換算結果のリンク" : "Conversion link");
      el("copy-feedback").replaceChildren(input);
      input.select();
    }
  });
  presets.forEach(a => a.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.replaceState(null, "", a.href);
    loadPlan();
    el("converter-title").focus();
  }));
  window.addEventListener("hashchange", () => { if (location.hash.startsWith("#cities=")) loadPlan(); });
  loadPlan();
  el("now").disabled = dateField.disabled = timeField.disabled = false;
})();
