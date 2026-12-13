"use strict";

const ja = document.documentElement.lang === "ja";
const locale = ja ? "ja-JP" : "en-US";
const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;
const rad = Math.PI / 180;
const zenith = -0.8333;
// Build formatters for the four visible places only.
const defaultNames = ["Los Angeles", "New York", "London", "Tokyo"];
const catalog = typeof horizonCities === "undefined" ? [
  ["Los Angeles", "ロサンゼルス", "US", "America/Los_Angeles", 34.0522, -118.2428],
  ["New York", "ニューヨーク", "US", "America/New_York", 40.7142, -74.0064],
  ["London", "ロンドン", "GB", "Europe/London", 51.5083, -0.1253],
  ["Tokyo", "東京", "JP", "Asia/Tokyo", 35.6544, 139.7447],
] : horizonCities;
const cityName = (place) => place[ja ? 1 : 0];
const defaults = defaultNames.map(name => catalog.find(place => place[0] === name));
const selected = defaults.slice();

// IANA tzdb 2026f. Only apply these changes on engines with outdated rules.
// Keep historical dates intact and let up-to-date engines handle future changes.
const ruleUpdates = {
  "America/Vancouver": [Date.UTC(2026, 2, 8, 10), Infinity, "Etc/GMT+7"],
  "Africa/Casablanca": [Date.UTC(2026, 8, 20, 1), Infinity, "UTC"],
  "America/Havana": [Date.UTC(2026, 2, 8, 5), Date.UTC(2027, 10, 7, 5), "Etc/GMT+4"],
};

function formatters(timeZone) {
  return {
    clock: new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
    date: new Intl.DateTimeFormat(locale, { timeZone, month: ja ? "numeric" : "short", day: "numeric" }),
    parts: new Intl.DateTimeFormat("en-GB", { timeZone, year: "numeric", month: "numeric", day: "numeric",
      hour: "numeric", minute: "numeric", hourCycle: "h23" }),
  };
}

function makeCity(place) {
  const [, , , timeZone, lat, lon] = place;
  const local = formatters(timeZone);
  const change = ruleUpdates[timeZone];
  if (change) {
    const [start, end, zone] = change;
    const updated = formatters(zone);
    const sample = Date.UTC(2026, 11, 13, 12);
    if (local.clock.format(sample) !== updated.clock.format(sample)) {
      const at = t => t >= start && t < end ? updated : local;
      return {
        lat, lon,
        clock: { format: t => at(t).clock.format(t) },
        date: { format: t => at(t).date.format(t) },
        parts: { formatToParts: t => at(t).parts.formatToParts(t) },
      };
    }
  }
  return { lat, lon, ...local };
}

// Calculate from full civil dates so the sign survives midnight and the date line.
function offsetMinutes(city, instant) {
  const p = Object.fromEntries(city.parts.formatToParts(instant).map(part => [part.type, part.value]));
  return Date.UTC(+p.year, p.month - 1, +p.day, +p.hour, +p.minute) / minute - Math.floor(instant / minute);
}

function difference(minutes) {
  if (!minutes) return ja ? "時差なし" : "Same time";
  const value = Math.abs(minutes);
  return (minutes < 0 ? "−" : "+") + Math.floor(value / 60) + ":" + String(value % 60).padStart(2, "0");
}

const utcClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
const utcStart = (time) => Math.floor(time / day) * day;
const isoDay = (time) => new Date(time).toISOString().slice(0, 10);
const clamp = (number, min, max) => Math.min(max, Math.max(min, number));

function solarAltitude(time, city) {
  // Same Meeus/NOAA solar coordinates and altitude threshold as the app's SolarCalculator.
  const century = (time / day + 2440587.5 - 2451545) / 36525;
  const meanLongitude = (280.46646 + century * (36000.76983 + century * 0.0003032)) * rad;
  const meanAnomaly = (357.52911 + century * (35999.05029 - 0.0001537 * century)) * rad;
  const eccentricity = 0.016708634 - century * (0.000042037 + 0.0000001267 * century);
  const center = Math.sin(meanAnomaly) * (1.914602 - century * (0.004817 + 0.000014 * century))
    + Math.sin(2 * meanAnomaly) * (0.019993 - 0.000101 * century)
    + Math.sin(3 * meanAnomaly) * 0.000289;
  const omega = (125.04 - 1934.136 * century) * rad;
  const apparent = meanLongitude + (center - 0.00569 - 0.00478 * Math.sin(omega)) * rad;
  const meanObliquity = 23 + (26 + (21.448 - century * (46.815 + century * (0.00059 - century * 0.001813))) / 60) / 60;
  const obliquity = (meanObliquity + 0.00256 * Math.cos(omega)) * rad;
  const declination = Math.asin(Math.sin(obliquity) * Math.sin(apparent));
  const y = Math.tan(obliquity / 2) ** 2;
  const equation = 4 / rad * (
    y * Math.sin(2 * meanLongitude) - 2 * eccentricity * Math.sin(meanAnomaly)
    + 4 * eccentricity * y * Math.sin(meanAnomaly) * Math.cos(2 * meanLongitude)
    - 0.5 * y ** 2 * Math.sin(4 * meanLongitude) - 1.25 * eccentricity ** 2 * Math.sin(2 * meanAnomaly)
  );
  const solarMinutes = ((time - utcStart(time)) / minute + equation + 4 * city.lon + 2880) % 1440;
  const hourAngle = (solarMinutes / 4 - 180) * rad;
  const latitude = city.lat * rad;
  return Math.asin(Math.sin(latitude) * Math.sin(declination)
    + Math.cos(latitude) * Math.cos(declination) * Math.cos(hourAngle)) / rad;
}

function solarEvents(city, start) {
  const events = [];
  // At high latitudes an entire day can pass without either event.
  // Scan adjacent UTC days as well so a local day or night can straddle UTC midnight.
  let left = start - 2 * day;
  let wasAbove = solarAltitude(left, city) >= zenith;
  const step = Math.abs(city.lat) > 64 ? minute : hour;
  for (let right = left + step; right <= start + 3 * day; right += step) {
    const above = solarAltitude(right, city) >= zenith;
    if (above !== wasAbove) {
      let low = left;
      let high = right;
      while (high - low > 1000) {
        const midpoint = (low + high) / 2;
        if ((solarAltitude(midpoint, city) >= zenith) === wasAbove) low = midpoint;
        else high = midpoint;
      }
      events.push({ time: Math.round((low + high) / 2000) * 1000, sunrise: above });
    }
    left = right;
    wasAbove = above;
  }
  return events;
}

function drawDial(canvas, civilMinutes, daylight, progress) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const size = canvas.width;
  const center = size / 2;
  const radius = center - 3;
  const point = (angle, distance) => [center + Math.cos(angle) * distance, center + Math.sin(angle) * distance];

  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.beginPath();
  ctx.arc(center, center, radius, 0, 2 * Math.PI);
  ctx.clip();

  ctx.fillStyle = "#071321";
  ctx.fillRect(0, 0, size, size);
  const sky = ctx.createLinearGradient(0, 0, 0, center);
  sky.addColorStop(0, daylight ? "#1a467d" : "#0a1628");
  sky.addColorStop(.65, daylight ? "#427fbb" : "#162c47");
  sky.addColorStop(1, daylight ? "#e0ba84" : "#456889");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, size, center);

  ctx.strokeStyle = daylight ? "#f9dfa6a6" : "#a0bad48c";
  ctx.lineWidth = size * .009;
  ctx.beginPath();
  ctx.moveTo(0, center);
  ctx.lineTo(size, center);
  ctx.stroke();

  for (let tick = 0; tick < 60; tick++) {
    const angle = tick * Math.PI / 30;
    const major = tick % 5 === 0;
    const outer = point(angle, radius * .97);
    const inner = point(angle, radius * (major ? .87 : .925));
    ctx.strokeStyle = major ? "#edf4fbaf" : "#a3b4c879";
    ctx.lineWidth = major ? size * .011 : size * .005;
    ctx.beginPath();
    ctx.moveTo(...outer);
    ctx.lineTo(...inner);
    ctx.stroke();
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, size, center);
  ctx.clip();
  const solarAngle = Math.PI * (1 + progress);
  const [x, y] = point(solarAngle, radius * .71);
  ctx.fillStyle = "#ffd074";
  ctx.beginPath();
  ctx.arc(x, y, size * .079, 0, 2 * Math.PI);
  ctx.fill();
  if (!daylight) {
    ctx.globalCompositeOperation = "source-atop";
    ctx.fillStyle = "#091727";
    ctx.beginPath();
    ctx.arc(x + size * .046, y - size * .038, size * .078, 0, 2 * Math.PI);
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
  }

  ctx.restore();
  ctx.lineCap = "round";
  for (const [angle, length, width] of [
    [civilMinutes * Math.PI / 360 - Math.PI / 2, .5, .034],
    [civilMinutes * Math.PI / 30 - Math.PI / 2, .71, .022],
  ]) {
    ctx.strokeStyle = "#f8f9ff";
    ctx.lineWidth = size * width;
    ctx.beginPath();
    ctx.moveTo(center, center);
    ctx.lineTo(...point(angle, radius * length));
    ctx.stroke();
  }
  ctx.fillStyle = "#fff4de";
  ctx.beginPath();
  ctx.arc(center, center, size * .028, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = "#95b0d86b";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(center, center, radius, 0, 2 * Math.PI);
  ctx.stroke();
}

function viewOf(row, city) {
  const canvas = row.querySelector("canvas");
  const clock = row.querySelector("time");
  const phase = row.querySelector(".clock-phase");
  const rise = row.querySelector(".sunrise");
  const set = row.querySelector(".sunset");
  const track = row.querySelector(".demo-track");
  let start = NaN;
  let events = [];

  function render(time) {
    if (utcStart(time) !== start) {
      start = utcStart(time);
      events = solarEvents(city, start);
      if (track) {
        const daylightBands = [];
        const boundaries = [start, ...events.map(e => e.time).filter(t => t > start && t < start + day), start + day];
        for (let i = 1; i < boundaries.length; i++) {
          const left = boundaries[i - 1], right = boundaries[i];
          if (solarAltitude((left + right) / 2, city) < zenith) continue;
          const band = document.createElement("span");
          band.className = "sun-band";
          band.style.left = (100 * (left - start) / day) + "%";
          band.style.width = (100 * (right - left) / day) + "%";
          daylightBands.push(band);
        }
        track.replaceChildren(...daylightBands);
      }
    }

    const nextIndex = events.findIndex((event) => event.time > time);
    const previous = nextIndex === -1 ? events[events.length - 1] : events[nextIndex - 1];
    const next = events[nextIndex];
    const localTime = city.clock.format(time);
    const [h, m] = localTime.split(":").map(Number);
    const localDate = city.date.format(time);
    const daylight = previous ? previous.sunrise : solarAltitude(time, city) >= zenith;
    const progress = previous && next ? clamp((time - previous.time) / (next.time - previous.time), 0, 1) : 0.5;
    clock.dateTime = localTime;
    clock.textContent = track ? `${localTime} · ${localDate}` : localTime;
    drawDial(canvas, h * 60 + m, daylight, progress);

    if (phase) {
      row.querySelector(".clock-date").textContent = localDate;
      phase.textContent = daylight ? (ja ? "昼" : "Day") : (ja ? "夜" : "Night");
      row.classList.toggle("is-day", daylight);
    }

    if (track) {
      const localEvents = events.filter((event) => city.date.format(event.time) === localDate);
      const morning = localEvents.find(e => e.sunrise);
      const evening = localEvents.find(e => !e.sunrise);
      rise.textContent = morning ? city.clock.format(morning.time) : "—";
      set.textContent = evening ? city.clock.format(evening.time) : "—";
      track.style.setProperty("--marker", `${100 * (time - start) / day}%`);
    }
  }

  return render;
}

const liveRows = [...document.querySelectorAll("#live-clocks .clock")];
const demoRows = [...document.querySelectorAll(".demo-row")];
const liveUtc = document.querySelector("#live-utc");
const reference = document.querySelector("#reference");
const resetCities = document.querySelector("#restore-cities");
const picker = document.querySelector("#city-picker");
const search = document.querySelector("#city-search");
const results = document.querySelector("#city-results");
const count = document.querySelector("#result-count");
const cities = [], liveViews = [], demoViews = [];
let editing = 0;

function setPlace(index, place) {
  const city = makeCity(place);
  const name = cityName(place);
  selected[index] = place;
  cities[index] = city;
  const button = liveRows[index].querySelector(".clock-city");
  button.textContent = name;
  button.setAttribute("aria-label", ja ? name + "を変更" : "Change " + name);
  demoRows[index].querySelector("strong").textContent = name;
  reference.options[index].textContent = name;
  liveViews[index] = viewOf(liveRows[index], city);
  demoViews[index] = viewOf(demoRows[index], city);
}

function renderLive() {
  const now = Date.now();
  liveUtc.dateTime = new Date(now).toISOString();
  liveUtc.textContent = utcClock.format(now) + " UTC";
  const offsets = cities.map(city => offsetMinutes(city, now));
  const base = reference.selectedIndex;
  liveViews.forEach((render, i) => {
    render(now);
    liveRows[i].querySelector(".clock-diff").textContent = i === base
      ? (ja ? "基準" : "Base") : difference(offsets[i] - offsets[base]);
  });
  resetCities.disabled = base === 0 && selected.every((place, i) => place === defaults[i]);
}

const normalize = s => s.normalize("NFKC").toLowerCase()
  .replace(/[ぁ-ゖ]/g, ch => String.fromCharCode(ch.charCodeAt(0) + 96))
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}]/gu, "");
const countries = typeof Intl.DisplayNames === "function" ? new Intl.DisplayNames([locale], { type: "region" }) : null;
let choices;
let enterChoice = null;
function listCities() {
  if (!choices) {
    const compare = new Intl.Collator(locale).compare;
    choices = catalog.map(place => {
      const country = countries?.of(place[2]) || place[2];
      const terms = [place[0], place[1], place[2], country].map(normalize);
      return { place, country, terms };
    }).sort((a, b) => compare(cityName(a.place), cityName(b.place)));
  }
  const query = normalize(search.value);
  const matches = choices.filter(c => c.terms.some(x => x.includes(query)));
  if (query) {
    const rank = c => c.terms.slice(0, 2).includes(query) ? 0 : c.terms.some(x => x.startsWith(query)) ? 1 : 2;
    matches.sort((a, b) => rank(a) - rank(b));
  }
  const exact = matches.filter(c => c.terms.slice(0, 2).includes(query));
  const candidate = exact.length === 1 ? exact[0] : (matches.length === 1 ? matches[0] : null);
  enterChoice = null;
  const fragment = document.createDocumentFragment();
  for (const {place, country} of matches) {
    const item = document.createElement("button");
    item.type = "button";
    const detail = document.createElement("small");
    const used = selected.indexOf(place);
    detail.textContent = country + (used >= 0 ? (ja ? " · 表示中" : " · In use") : "");
    item.append(cityName(place), detail);
    item.disabled = used >= 0;
    if (query && !item.disabled && place === candidate?.place) enterChoice = item;
    item.addEventListener("click", () => {
      try {
        setPlace(editing, place);
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        count.textContent = ja ? "このブラウザは選んだタイムゾーンに対応していません。" : "This browser does not support that time zone.";
        return;
      }
      renderLive();
      renderDemo();
      picker.close();
    });
    fragment.append(item);
  }
  count.textContent = matches.length ? (ja ? matches.length + "件" : matches.length + (matches.length === 1 ? " result" : " results"))
    : (ja ? "該当する都市がありません" : "No cities found");
  results.replaceChildren(fragment);
  results.scrollTop = 0;
}

liveRows.forEach((row, i) => {
  setPlace(i, selected[i]);
  const button = row.querySelector(".clock-city");
  button.disabled = catalog.length <= 4 || !picker.showModal;
  button.addEventListener("click", () => {
    editing = i;
    pause();
    search.value = "";
    const name = cityName(selected[i]);
    document.querySelector("#picker-context").textContent = ja ? name + "の代わりに表示する都市を検索" : "Find a city to replace " + name;
    picker.showModal();
    listCities();
    search.focus();
  });
});
search.addEventListener("input", listCities);
search.addEventListener("keydown", event => {
  if (event.isComposing) return;
  const first = results.querySelector("button:enabled");
  if (event.key === "ArrowDown" && first) { event.preventDefault(); first.focus(); }
  if (event.key === "Enter") { event.preventDefault(); enterChoice?.click(); }
});
picker.addEventListener("close", () => {
  enterChoice = null;
  results.replaceChildren();
  liveRows[editing].querySelector(".clock-city").focus({preventScroll: true});
});
reference.selectedIndex = 0;
reference.disabled = false;
reference.addEventListener("change", renderLive);
resetCities.addEventListener("click", () => {
  defaults.forEach((place, i) => setPlace(i, place));
  reference.selectedIndex = 0;
  renderLive();
  renderDemo();
});
function tick() {
  if (!document.hidden) renderLive();
  window.setTimeout(tick, minute - Date.now() % minute + 25);
}
tick();
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) renderLive();
});

const output = document.querySelector("#utc-time");
const date = document.querySelector("#demo-date");
const slider = document.querySelector("#scrub");
const play = document.querySelector("#play");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
let animation = null;
const demoStart = Date.now();
date.value = isoDay(demoStart);
slider.value = Math.floor((demoStart - utcStart(demoStart)) / minute);
date.disabled = false;
slider.disabled = false;
play.disabled = false;

function renderDemo() {
  play.disabled = !date.value || !date.validity.valid;
  slider.disabled = play.disabled;
  document.querySelector(".demo-rows").hidden = play.disabled;
  if (play.disabled) {
    output.value = "–:–";
    slider.removeAttribute("aria-valuetext");
    return;
  }
  const time = Date.parse(`${date.value}T00:00:00Z`) + Number(slider.value) * minute;
  const utc = utcClock.format(time);
  output.value = utc;
  slider.setAttribute("aria-valuetext", `${utc} UTC`);
  demoViews.forEach((render) => render(time));
}

function pause() {
  if (animation !== null) window.clearInterval(animation);
  animation = null;
  play.querySelector("span").textContent = "▶";
  play.setAttribute("aria-label", ja ? "再生" : "Play");
}

play.addEventListener("click", () => {
  if (animation !== null) {
    pause();
    return;
  }
  if (!date.value || !date.validity.valid) return;
  play.querySelector("span").textContent = "Ⅱ";
  play.setAttribute("aria-label", ja ? "一時停止" : "Pause");
  animation = window.setInterval(() => {
    slider.value = (Number(slider.value) + (motion.matches ? 36 : 12)) % 1440;
    renderDemo();
  }, motion.matches ? 300 : 100);
});
slider.addEventListener("input", () => {
  pause();
  renderDemo();
});
date.addEventListener("input", () => {
  pause();
  renderDemo();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
pause();
renderDemo();
