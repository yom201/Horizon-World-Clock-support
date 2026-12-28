(() => {
  const demo = document.getElementById("schedule-demo");
  const form = document.getElementById("demo-form");
  const edit = document.getElementById("demo-edit");
  // An older cached page can still show the localized screenshot.
  if (!demo || !form || !edit) return;
  const fields = form.elements;
  const draft = document.getElementById("demo-draft");
  const repeat = document.getElementById("demo-repeat");
  const oneTime = document.getElementById("demo-once");
  const video = document.getElementById("demo-video");
  const times = document.getElementById("demo-times");
  const timeTemplate = document.getElementById("demo-time-row");
  const add = document.getElementById("demo-add");
  const start = document.getElementById("demo-submit");
  const stop = document.getElementById("demo-stop");
  const status = document.getElementById("demo-status");
  const next = document.getElementById("demo-next");
  const nextTime = document.getElementById("demo-next-time");
  const nextDate = document.getElementById("demo-next-date");
  const camera = document.getElementById("demo-camera");
  const lens = document.getElementById("demo-lens");
  const instants = [document.getElementById("demo-start"), document.getElementById("demo-end")];
  const summary = document.getElementById("demo-summary");
  const message = document.getElementById("demo-message");
  const japanese = document.documentElement.lang === "ja";
  const text = (english, japaneseText) => japanese ? japaneseText : english;
  const displayDate = new Intl.DateTimeFormat(text("en", "ja"), {
    month: "short", day: "numeric", year: "numeric",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
  const calendar = new Intl.DateTimeFormat(text("en", "ja"), {
    year: "numeric", month: "short", day: "numeric",
  });
  const shortDate = new Intl.DateTimeFormat(text("en", "ja"), { month: "short", day: "numeric" });
  const minute = 60_000;
  const maxTimes = 30;
  let invalidField;

  function inputDate(date) {
    const local = new Date(date.getTime() - date.getTimezoneOffset() * minute);
    return local.toISOString().slice(0, 16);
  }

  function selectedLabel(select) {
    return select.selectedOptions[0].textContent;
  }

  function fillOptions(select, labels) {
    select.replaceChildren(...labels.map(label => new Option(label)));
  }

  function updateCameraOptions() {
    const rear = fields.lens.value === "rear";
    fillOptions(fields.zoom, rear ? ["1×", "1.5×", "2×", "3×"] : ["1×", "1.5×"]);
    if (fields.kind.value === "video") {
      fillOptions(fields.resolution, [text("Auto", "自動"), "Full HD", "HD", "SD"]);
    } else {
      fillOptions(fields.resolution, rear
        ? [text("Auto", "自動"), "4000 × 3000", "1920 × 1080"]
        : [text("Auto", "自動"), "3264 × 2448", "1920 × 1080"]);
    }
  }

  function updateTimes() {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    for (const button of instants) {
      const field = document.getElementById(button.getAttribute("aria-controls")).querySelector("input");
      const stamp = timeValue(field);
      let day = "—";
      if (Number.isFinite(stamp)) {
        const date = new Date(stamp);
        if (date.toDateString() === today.toDateString()) day = text("Today", "今日");
        else if (date.toDateString() === tomorrow.toDateString()) day = text("Tomorrow", "明日");
        else day = date.getFullYear() === today.getFullYear() ? shortDate.format(date) : calendar.format(date);
      }
      button.querySelector(".demo-day").textContent = day;
      button.querySelector(".demo-time").textContent = Number.isFinite(stamp) ? field.value.slice(11, 16) : "--:--";
    }
  }

  function showEditor(active) {
    for (const button of instants) {
      const editor = document.getElementById(button.getAttribute("aria-controls"));
      editor.hidden = button !== active;
      button.setAttribute("aria-expanded", String(!editor.hidden));
    }
  }

  for (const button of instants) {
    button.addEventListener("click", () => {
      const editor = document.getElementById(button.getAttribute("aria-controls"));
      const opening = editor.hidden;
      showEditor(opening ? button : null);
      if (opening) editor.querySelector("input").focus();
    });
  }

  function updateLens() {
    lens.textContent = (fields.lens.value === "rear" ? text("Rear", "背面") : text("Front", "前面"))
      + " · " + selectedLabel(fields.zoom);
  }

  function updateSections() {
    const repeating = fields.mode.value === "repeat";
    repeat.hidden = repeat.disabled = !repeating;
    oneTime.hidden = oneTime.disabled = repeating;
    video.hidden = video.disabled = fields.kind.value !== "video";
  }

  function clearMessage(text = "") {
    invalidField?.removeAttribute("aria-invalid");
    invalidField?.removeAttribute("aria-describedby");
    invalidField = undefined;
    message.removeAttribute("data-error");
    message.textContent = text;
  }

  function reject(field, text) {
    invalidField = field;
    field.setAttribute("aria-invalid", "true");
    field.setAttribute("aria-describedby", message.id);
    message.dataset.error = "";
    message.textContent = text;
    if (field === fields.start) showEditor(instants[0]);
    if (field === fields.end) showEditor(instants[1]);
    field.focus();
    return null;
  }

  function refreshTimeRows() {
    const rows = [...times.children];
    rows.forEach((row, index) => {
      const field = row.querySelector("input");
      const label = row.querySelector("label");
      const remove = row.querySelector("button");
      field.id = "demo-capture-time-" + (index + 1);
      label.htmlFor = field.id;
      label.textContent = text(`Capture ${index + 1}`, `撮影 ${index + 1}`);
      remove.setAttribute("aria-label", text(`Remove capture ${index + 1}`, `撮影 ${index + 1}を削除`));
      remove.hidden = rows.length === 1;
    });
    add.disabled = rows.length >= maxTimes;
    add.textContent = add.disabled ? text("30 times added", "30件追加済み") : text("Add time", "日時を追加");
  }

  function addTime(value, focus = false) {
    if (times.children.length >= maxTimes) return;
    const row = timeTemplate.content.firstElementChild.cloneNode(true);
    const input = row.querySelector("input");
    input.value = value;
    times.append(row);
    refreshTimeRows();
    if (focus) input.focus();
  }

  function timeValue(field) {
    const date = new Date(field.value);
    return Number.isFinite(date.getTime()) && inputDate(date) === field.value
      ? date.getTime()
      : NaN;
  }

  function draftSchedule() {
    const duration = fields.kind.value === "video" ? Number(fields.duration.value) : 0;
    const now = Date.now();
    if (fields.mode.value === "once") {
      const slots = [...times.querySelectorAll("input")]
        .map(field => ({ field, time: timeValue(field) }));
      const invalid = slots.find(slot => !(slot.time > now));
      if (invalid) return reject(invalid.field, text("Choose a capture time in the future.", "未来の撮影日時を指定してください。"));
      slots.sort((a, b) => a.time - b.time);
      for (let index = 1; index < slots.length; index += 1) {
        const previous = slots[index - 1];
        const current = slots[index];
        if (current.time === previous.time) return reject(current.field, text("Choose a different time for each capture.", "撮影日時が重複しています。"));
        if (duration && current.time - previous.time <= duration * minute) {
          return reject(current.field, text("Leave more time between captures than the video length.", "動画の長さより長い間隔を空けてください。"));
        }
      }
      return { time: slots[0].time, cadence: text(`Schedule · ${slots.length}${slots.length === 1 ? " capture" : " captures"}`, `日時指定・${slots.length}件`) };
    }

    const first = timeValue(fields.start);
    const last = timeValue(fields.end);
    const interval = fields.interval.valueAsNumber;
    if (!(first > now)) return reject(fields.start, text("Choose a start time in the future.", "未来の開始日時を指定してください。"));
    if (!(last > first)) return reject(fields.end, text("Choose an end time after the start.", "終了日時は開始日時より後にしてください。"));
    if (!Number.isInteger(interval) || interval < 1) return reject(fields.interval, text("Enter a whole number of minutes, at least 1.", "間隔は1分以上の整数で入力してください。"));
    if (interval <= duration) return reject(fields.interval, text("Set an interval longer than the video length.", "動画の長さより長い間隔を設定してください。"));
    if (last - first < duration * minute) return reject(fields.end, text("Leave enough time to record the first video.", "最初の動画を撮り終えられる終了日時を指定してください。"));
    return { time: first, cadence: text(`Repeat · every ${interval} min`, `繰り返し・${interval}分間隔`), end: last };
  }

  function showSchedule({ time, cadence, end }) {
    const isVideo = fields.kind.value === "video";
    const capture = isVideo
      ? text(
        `Video · ${selectedLabel(fields.duration)} · ${selectedLabel(fields.audio).toLowerCase()}`,
        `動画・${selectedLabel(fields.duration)}・音声${selectedLabel(fields.audio)}`
      )
      : text("Photo", "写真");
    const rows = [
      [text("Schedule", "予約方法"), cadence],
      [text("Capture", "撮影の種類"), capture],
      [text("Camera", "カメラ"), selectedLabel(fields.lens) + " · " + selectedLabel(fields.zoom)],
      [text("Resolution", "解像度"), selectedLabel(fields.resolution)],
      [text("Save to", "保存先"), selectedLabel(fields.destination)],
    ];
    if (end) rows.splice(1, 0, [text("Ends", "終了日時"), displayDate.format(end)]);
    summary.replaceChildren(...rows.map(([name, value]) => {
      const item = document.createElement("div");
      const title = document.createElement("dt");
      const detail = document.createElement("dd");
      title.textContent = name;
      detail.textContent = value;
      item.append(title, detail);
      return item;
    }));
    nextTime.textContent = inputDate(new Date(time)).slice(11, 16);
    nextDate.textContent = calendar.format(time);
    draft.hidden = start.hidden = true;
    status.hidden = edit.hidden = stop.hidden = false;
    status.scrollTop = 0;
    clearMessage(text("Preview only. Your camera stays off.", "操作デモです。実際の撮影は行いません。"));
    next.focus();
  }

  function openDraft() {
    status.hidden = edit.hidden = stop.hidden = true;
    draft.hidden = start.hidden = false;
    showEditor(null);
    updateTimes();
    draft.scrollTop = 0;
  }

  function reset() {
    const first = new Date();
    first.setDate(first.getDate() + 1);
    first.setHours(17, 30, 0, 0);
    const end = new Date(first);
    end.setHours(19, 0, 0, 0);
    form.reset();
    fields.start.value = inputDate(first);
    fields.end.value = inputDate(end);
    times.replaceChildren();
    addTime(inputDate(first));
    updateSections();
    updateCameraOptions();
    updateLens();
    camera.open = false;
    openDraft();
    clearMessage();
  }

  form.addEventListener("input", event => {
    clearMessage();
    if (event.target === fields.start || event.target === fields.end) updateTimes();
  });
  form.addEventListener("change", event => {
    const name = event.target.name;
    if (name === "mode") showEditor(null);
    if (name === "mode" || name === "kind") updateSections();
    if (name === "kind" || name === "lens") updateCameraOptions();
    if (name === "kind" || name === "lens" || name === "zoom") updateLens();
    if (name === "start" || name === "end") updateTimes();
  });

  add.addEventListener("click", () => {
    const previous = [...times.querySelectorAll("input")].map(timeValue).filter(Number.isFinite);
    const latest = Math.max(Date.now(), ...previous);
    clearMessage();
    addTime(inputDate(new Date(latest + 30 * minute)), true);
  });

  times.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button || times.children.length === 1) return;
    clearMessage();
    button.closest(".demo-one-time").remove();
    refreshTimeRows();
    add.focus();
  });

  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!status.hidden) return;
    clearMessage();
    const schedule = draftSchedule();
    if (schedule) showSchedule(schedule);
  });

  edit.addEventListener("click", () => {
    openDraft();
    clearMessage();
    draft.querySelector('input[name="mode"]:checked').focus();
  });

  stop.addEventListener("click", () => {
    openDraft();
    clearMessage(text("Schedule preview stopped.", "予約のプレビューを停止しました。"));
    draft.querySelector('input[name="mode"]:checked').focus();
  });

  document.getElementById("demo-reset").addEventListener("click", () => {
    reset();
    clearMessage(text("Preview settings reset.", "設定を初期化しました。"));
  });

  reset();
  document.getElementById("demo-caption").textContent = text("Interactive preview. Settings apply only in this browser.", "ブラウザで試せる操作デモです。実際の撮影は行いません。");
  document.getElementById("schedule-demo-fallback").hidden = true;
  demo.hidden = false;
})();
