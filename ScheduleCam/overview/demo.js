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
  const language = document.documentElement.lang;
  const translations = {
    "ko": {
      "Auto": "자동",
      "Today": "오늘",
      "Tomorrow": "내일",
      "Rear": "후면",
      "Front": "전면",
      "Capture {n}": "촬영 {n}",
      "Remove capture {n}": "촬영 {n} 삭제",
      "30 times added": "30개 추가됨",
      "Add time": "일시 추가",
      "Choose a capture time in the future.": "현재 이후의 촬영 시간을 선택하세요.",
      "Choose a different time for each capture.": "촬영마다 다른 시간을 선택하세요.",
      "Leave more time between captures than the video length.": "촬영 시간 간격을 동영상 길이보다 길게 설정하세요.",
      "Schedule · {n} capture": "날짜·시간 · {n}개",
      "Schedule · {n} captures": "날짜·시간 · {n}개",
      "Choose a start time in the future.": "현재 이후의 시작 시간을 선택하세요.",
      "Choose an end time after the start.": "종료 시간을 시작 시간보다 늦게 설정하세요.",
      "Enter a whole number of minutes, at least 1.": "1 이상의 정수를 분 단위로 입력하세요.",
      "Set an interval longer than the video length.": "촬영 간격을 동영상 길이보다 길게 설정하세요.",
      "Leave enough time to record the first video.": "첫 번째 동영상을 끝까지 녹화할 수 있도록 종료 시간을 늦추세요.",
      "Repeat · every {n} min": "반복 · {n}분 간격",
      "Video · {length} · {audio}": "동영상 · {length} · {audio}",
      "Photo": "사진",
      "Schedule": "예약 방식",
      "Capture": "촬영 유형",
      "Camera": "카메라",
      "Resolution": "해상도",
      "Save to": "저장 위치",
      "Ends": "종료 일시",
      "Preview only. Your camera stays off.": "체험용 데모입니다. 실제 카메라는 켜지지 않습니다.",
      "Schedule preview stopped.": "예약 데모를 중지했습니다.",
      "Preview settings reset.": "데모 설정을 초기화했습니다.",
      "Interactive preview. Settings apply only in this browser.": "직접 조작해 볼 수 있는 데모입니다. 설정은 이 브라우저에만 적용됩니다."
    },
    "zh-Hant": {
      "Auto": "自動",
      "Today": "今天",
      "Tomorrow": "明天",
      "Rear": "後置",
      "Front": "前置",
      "Capture {n}": "第 {n} 次拍攝",
      "Remove capture {n}": "移除第 {n} 次拍攝",
      "30 times added": "已新增 30 個時間",
      "Add time": "新增時間",
      "Choose a capture time in the future.": "請選擇未來的拍攝時間。",
      "Choose a different time for each capture.": "每次拍攝請選擇不同的時間。",
      "Leave more time between captures than the video length.": "拍攝時間的間隔必須長於影片長度。",
      "Schedule · {n} capture": "指定時間・{n} 次拍攝",
      "Schedule · {n} captures": "指定時間・{n} 次拍攝",
      "Choose a start time in the future.": "請選擇未來的開始時間。",
      "Choose an end time after the start.": "結束時間必須晚於開始時間。",
      "Enter a whole number of minutes, at least 1.": "請輸入 1 以上的整數分鐘。",
      "Set an interval longer than the video length.": "請將拍攝間隔設為長於影片長度。",
      "Leave enough time to record the first video.": "請預留足夠時間，以便錄完第一段影片。",
      "Repeat · every {n} min": "重複・每 {n} 分鐘",
      "Video · {length} · {audio}": "影片・{length}・{audio}",
      "Photo": "相片",
      "Schedule": "排程方式",
      "Capture": "拍攝類型",
      "Camera": "相機",
      "Resolution": "解析度",
      "Save to": "儲存位置",
      "Ends": "結束時間",
      "Preview only. Your camera stays off.": "僅供試用，不會開啟您的相機。",
      "Schedule preview stopped.": "已停止示範預約。",
      "Preview settings reset.": "已重設示範設定。",
      "Interactive preview. Settings apply only in this browser.": "可實際操作的示範，設定只會套用於這個瀏覽器。"
    },
    "de": {
      "Auto": "Automatisch",
      "Today": "Heute",
      "Tomorrow": "Morgen",
      "Rear": "Hinten",
      "Front": "Vorne",
      "Capture {n}": "Aufnahme {n}",
      "Remove capture {n}": "Aufnahme {n} entfernen",
      "30 times added": "30 Termine hinzugefügt",
      "Add time": "Termin hinzufügen",
      "Choose a capture time in the future.": "Wähle eine Aufnahmezeit in der Zukunft.",
      "Choose a different time for each capture.": "Wähle für jede Aufnahme eine andere Zeit.",
      "Leave more time between captures than the video length.": "Der Abstand zwischen den Aufnahmen muss länger als das Video sein.",
      "Schedule · {n} capture": "Termin · {n} Aufnahme",
      "Schedule · {n} captures": "Termin · {n} Aufnahmen",
      "Choose a start time in the future.": "Wähle einen Start in der Zukunft.",
      "Choose an end time after the start.": "Wähle ein Ende nach dem Start.",
      "Enter a whole number of minutes, at least 1.": "Gib ganze Minuten ein, mindestens 1.",
      "Set an interval longer than the video length.": "Wähle ein Intervall, das länger als das Video ist.",
      "Leave enough time to record the first video.": "Plane genug Zeit für das erste Video ein.",
      "Repeat · every {n} min": "Wiederholen · alle {n} Min.",
      "Video · {length} · {audio}": "Video · {length} · {audio}",
      "Photo": "Foto",
      "Schedule": "Planungsart",
      "Capture": "Aufnahmetyp",
      "Camera": "Kamera",
      "Resolution": "Auflösung",
      "Save to": "Speicherort",
      "Ends": "Ende",
      "Preview only. Your camera stays off.": "Nur eine Vorschau. Deine Kamera bleibt aus.",
      "Schedule preview stopped.": "Zeitplan-Vorschau gestoppt.",
      "Preview settings reset.": "Einstellungen der Vorschau zurückgesetzt.",
      "Interactive preview. Settings apply only in this browser.": "Interaktive Vorschau. Die Einstellungen gelten nur in diesem Browser."
    },
    "pt-BR": {
      "Auto": "Automática",
      "Today": "Hoje",
      "Tomorrow": "Amanhã",
      "Rear": "Traseira",
      "Front": "Frontal",
      "Capture {n}": "Captura {n}",
      "Remove capture {n}": "Remover captura {n}",
      "30 times added": "30 horários adicionados",
      "Add time": "Adicionar horário",
      "Choose a capture time in the future.": "Escolha um horário de captura no futuro.",
      "Choose a different time for each capture.": "Escolha um horário diferente para cada captura.",
      "Leave more time between captures than the video length.": "Deixe entre as capturas um intervalo maior que a duração do vídeo.",
      "Schedule · {n} capture": "Agendar · {n} captura",
      "Schedule · {n} captures": "Agendar · {n} capturas",
      "Choose a start time in the future.": "Escolha um início no futuro.",
      "Choose an end time after the start.": "Escolha um término posterior ao início.",
      "Enter a whole number of minutes, at least 1.": "Digite um número inteiro de minutos, a partir de 1.",
      "Set an interval longer than the video length.": "Defina um intervalo maior que a duração do vídeo.",
      "Leave enough time to record the first video.": "Deixe tempo suficiente para gravar o primeiro vídeo.",
      "Repeat · every {n} min": "Repetir · a cada {n} min",
      "Video · {length} · {audio}": "Vídeo · {length} · {audio}",
      "Photo": "Foto",
      "Schedule": "Tipo de agendamento",
      "Capture": "Tipo de captura",
      "Camera": "Câmera",
      "Resolution": "Resolução",
      "Save to": "Salvar em",
      "Ends": "Término",
      "Preview only. Your camera stays off.": "É só uma demonstração. Sua câmera não será ligada.",
      "Schedule preview stopped.": "Demonstração do agendamento interrompida.",
      "Preview settings reset.": "Configurações da demonstração redefinidas.",
      "Interactive preview. Settings apply only in this browser.": "Demonstração interativa. As configurações valem só neste navegador."
    },
    "es": {
      "Auto": "Automática",
      "Today": "Hoy",
      "Tomorrow": "Mañana",
      "Rear": "Trasera",
      "Front": "Frontal",
      "Capture {n}": "Captura {n}",
      "Remove capture {n}": "Quitar captura {n}",
      "30 times added": "30 horarios añadidos",
      "Add time": "Añadir horario",
      "Choose a capture time in the future.": "Elige una hora de captura futura.",
      "Choose a different time for each capture.": "Elige una hora distinta para cada captura.",
      "Leave more time between captures than the video length.": "Deja entre capturas un intervalo mayor que la duración del vídeo.",
      "Schedule · {n} capture": "Programar · {n} captura",
      "Schedule · {n} captures": "Programar · {n} capturas",
      "Choose a start time in the future.": "Elige un inicio futuro.",
      "Choose an end time after the start.": "Elige un fin posterior al inicio.",
      "Enter a whole number of minutes, at least 1.": "Introduce un número entero de minutos, a partir de 1.",
      "Set an interval longer than the video length.": "Define un intervalo mayor que la duración del vídeo.",
      "Leave enough time to record the first video.": "Deja tiempo suficiente para grabar el primer vídeo.",
      "Repeat · every {n} min": "Repetir · cada {n} min",
      "Video · {length} · {audio}": "Vídeo · {length} · {audio}",
      "Photo": "Foto",
      "Schedule": "Tipo de programación",
      "Capture": "Tipo de captura",
      "Camera": "Cámara",
      "Resolution": "Resolución",
      "Save to": "Guardar en",
      "Ends": "Fin",
      "Preview only. Your camera stays off.": "Es solo una demo. Tu cámara no se activará.",
      "Schedule preview stopped.": "Demo de programación detenida.",
      "Preview settings reset.": "Ajustes de la demo restablecidos.",
      "Interactive preview. Settings apply only in this browser.": "Demo interactiva. Los ajustes solo se aplican en este navegador."
    }
  };
  // English text is the key. {name} marks a value inserted after translation.
  const text = (english, japanese, values = {}) =>
    (language === "ja" ? japanese : translations[language]?.[english] ?? english)
      .replace(/\{(\w+)\}/g, (_, name) => values[name]);
  const displayDate = new Intl.DateTimeFormat(language, {
    month: "short", day: "numeric", year: "numeric",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
  const calendar = new Intl.DateTimeFormat(language, {
    year: "numeric", month: "short", day: "numeric",
  });
  const shortDate = new Intl.DateTimeFormat(language, { month: "short", day: "numeric" });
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
      label.textContent = text("Capture {n}", "撮影 {n}", { n: index + 1 });
      remove.setAttribute("aria-label", text("Remove capture {n}", "撮影 {n}を削除", { n: index + 1 }));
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
      return { time: slots[0].time, cadence: text(slots.length === 1 ? "Schedule · {n} capture" : "Schedule · {n} captures", "日時指定・{n}件", { n: slots.length }) };
    }

    const first = timeValue(fields.start);
    const last = timeValue(fields.end);
    const interval = fields.interval.valueAsNumber;
    if (!(first > now)) return reject(fields.start, text("Choose a start time in the future.", "未来の開始日時を指定してください。"));
    if (!(last > first)) return reject(fields.end, text("Choose an end time after the start.", "終了日時は開始日時より後にしてください。"));
    if (!Number.isInteger(interval) || interval < 1) return reject(fields.interval, text("Enter a whole number of minutes, at least 1.", "間隔は1分以上の整数で入力してください。"));
    if (interval <= duration) return reject(fields.interval, text("Set an interval longer than the video length.", "動画の長さより長い間隔を設定してください。"));
    if (last - first < duration * minute) return reject(fields.end, text("Leave enough time to record the first video.", "最初の動画を撮り終えられる終了日時を指定してください。"));
    return { time: first, cadence: text("Repeat · every {n} min", "繰り返し・{n}分間隔", { n: interval }), end: last };
  }

  function showSchedule({ time, cadence, end }) {
    const isVideo = fields.kind.value === "video";
    const audio = selectedLabel(fields.audio);
    const capture = isVideo
      ? text(
        "Video · {length} · {audio}",
        "動画・{length}・音声{audio}",
        { length: selectedLabel(fields.duration), audio: audio[0].toLowerCase() + audio.slice(1) }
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
