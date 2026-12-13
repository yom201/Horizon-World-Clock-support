"use strict";

// Only localized landing pages provide this payload. The other tools retain
// their existing English/Japanese wording and language-independent URL keys.
const clockCopy = JSON.parse(document.getElementById("clock-locale")?.textContent || "null");
const ja = document.documentElement.lang === "ja";
const locale = clockCopy ? document.documentElement.lang : (ja ? "ja-JP" : "en-US");
const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;
const rad = Math.PI / 180;
const zenith = -0.8333;
// Use the same city names, calendar rules and offsets on all three tools.
const defaultNames = ["Los Angeles", "New York", "London", "Tokyo"];
const catalog = typeof horizonCities === "undefined" ? [
  ["Los Angeles", "ロサンゼルス", "US", "America/Los_Angeles", 34.0522, -118.2428],
  ["New York", "ニューヨーク", "US", "America/New_York", 40.7142, -74.0064],
  ["London", "ロンドン", "GB", "Europe/London", 51.5083, -0.1253],
  ["Tokyo", "東京", "JP", "Asia/Tokyo", 35.6544, 139.7447],
] : horizonCities;
const cityName = (place) => clockCopy?.cities[place[0]] ?? place[ja ? 1 : 0];
const defaults = defaultNames.map(name => catalog.find(place => place[0] === name));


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
  if (!minutes) return clockCopy ? "±0:00" : (ja ? "時差なし" : "Same time");
  const value = Math.abs(minutes);
  return (minutes < 0 ? "−" : "+") + Math.floor(value / 60) + ":" + String(value % 60).padStart(2, "0");
}

const utcClock = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});
const utcStart = (time) => Math.floor(time / day) * day;
const isoDay = (time) => new Date(time).toISOString().slice(0, 10);
const clamp = (number, min, max) => Math.min(max, Math.max(min, number));

const normalize = s => s.normalize("NFKC").toLowerCase()
  .replace(/[ぁ-ゖ]/g, ch => String.fromCharCode(ch.charCodeAt(0) + 96))
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^\p{L}\p{N}\p{M}]/gu, "");
const countries = typeof Intl.DisplayNames === "function" ? new Intl.DisplayNames([locale], { type: "region" }) : null;

// Keys remain stable when the catalog is reordered. Unknown fragments are ignored.
const cityKey = p => p[0].normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const placesByKey = new Map(catalog.map(p => [cityKey(p), p]));
const utcLabel = mins => mins ? "UTC" + difference(mins) : "UTC";
const civilDate = (city, t) => isoDay(t + offsetMinutes(city, t) * minute);

function linkPlaces(n, fallback) {
  const keys = (new URLSearchParams(location.hash.slice(1)).get("cities") || "").split(",").slice(0, n);
  const places = keys.map(key => placesByKey.get(key)).filter(Boolean);
  const unique = Array.from(new Set([...places, ...fallback])).slice(0, n);
  let resolved = unique;
  try { unique.forEach(makeCity); } catch { resolved = fallback.slice(); }
  const invalid = keys[0] !== "" && keys.some((k, i) => !resolved[i] || k !== cityKey(resolved[i]));
  document.querySelector(".link-warning").textContent = invalid ?
    clockCopy?.badCity ?? (ja ? "リンクの一部の都市を表示できません。都市名を確認して選び直してください。" :
      "Some linked cities could not be loaded. Check the city names before using these times.") : "";
  return resolved;
}
function cityFragment(places) {
  return "#cities=" + places.map(cityKey).join(",");
}

function bindPicker(buttons, selected, choose, beforeOpen = () => {}) {
  let editing = 0;
  const picker = document.querySelector("#city-picker");
  const search = document.querySelector("#city-search");
  const results = document.querySelector("#city-results");
  const count = document.querySelector("#result-count");
  let choices;
  let enterChoice = null;
  function listCities() {
    if (!choices) {
      const compare = new Intl.Collator(locale).compare;
      choices = catalog.map(place => {
        const country = countries?.of(place[2]) || place[2];
        const terms = [place[0], place[1], cityName(place), place[2], country].map(normalize);
        return { place, country, terms };
      }).sort((a, b) => compare(cityName(a.place), cityName(b.place)));
    }
    const query = normalize(search.value);
    const matches = choices.filter(c => c.terms.some(x => x.includes(query)));
    if (query) {
      const rank = c => c.terms.slice(0, 3).includes(query) ? 0 : c.terms.some(x => x.startsWith(query)) ? 1 : 2;
      matches.sort((a, b) => rank(a) - rank(b));
    }
    const exact = matches.filter(c => c.terms.slice(0, 3).includes(query));
    const candidate = exact.length === 1 ? exact[0] : (matches.length === 1 ? matches[0] : null);
    enterChoice = null;
    const fragment = document.createDocumentFragment();
    for (const {place, country} of matches) {
      const item = document.createElement("button");
      item.type = "button";
      const detail = document.createElement("small");
      const used = selected.indexOf(place);
      detail.textContent = country + (used >= 0 ? (clockCopy ? " · " + clockCopy.inUse : ja ? " · 表示中" : " · In use") : "");
      item.append(cityName(place), detail);
      item.disabled = used >= 0;
      if (query && !item.disabled && place === candidate?.place) enterChoice = item;
      item.addEventListener("click", () => {
        try {
          choose(editing, place);
        } catch (error) {
          if (!(error instanceof RangeError)) throw error;
          count.textContent = clockCopy ? clockCopy.badCity : ja ? "このブラウザは選んだタイムゾーンに対応していません。" : "This browser does not support that time zone.";
          return;
        }
        picker.close();
      });
      fragment.append(item);
    }
    count.textContent = clockCopy ? (matches.length ? new Intl.NumberFormat(locale).format(matches.length) : clockCopy.empty)
      : matches.length ? (ja ? matches.length + "件" : matches.length + (matches.length === 1 ? " result" : " results"))
      : (ja ? "該当する都市がありません" : "No cities found");
    results.replaceChildren(fragment);
    results.scrollTop = 0;
  }

  buttons.forEach((button, i) => {
    button.disabled = catalog.length <= 4 || !picker.showModal;
    button.addEventListener("click", () => {
      editing = i;
      beforeOpen();
      search.value = "";
      const name = cityName(selected[i]);
      document.querySelector("#picker-context").textContent = clockCopy ? clockCopy.pick + " · " + name : ja ? name + "の代わりに表示する都市を検索" : "Find a city to replace " + name;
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
    buttons[editing].focus({preventScroll: true});
  });
}
