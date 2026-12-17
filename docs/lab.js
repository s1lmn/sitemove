"use strict";

const get = (sel) => document.querySelector(sel);
const encoder = new TextEncoder();
const payloads = {
  "database.json": '{"pages":["Полевой журнал"],"authors":["Редактор"],"link":"https://source.sitemove.test/catalog"}',
  "uploads/receipt.txt": "SiteMove fixture bytes (source)\n",
  "site-options.json": '{"title":"Полевой журнал","site":"https://source.sitemove.test","public":true}'
};
const original = Object.freeze({ title: "Приёмная площадка", state: "До переноса" });
const imported = Object.freeze({ title: "Полевой журнал", state: "Перенос подтверждён" });

let backup = null;
let before = null;
let target = original;
let journal = [];
let busy = false;

async function sha(value) {
  const bytes = encoder.encode(value);
  const buffer = await crypto.subtle.digest("SHA-256", bytes);
  return { size: bytes.byteLength, hash: Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, "0")).join("") };
}

function status(message, tone = "") {
  get("#result").textContent = message;
  get("#result").dataset.state = tone;
}

function record(message, tone = "ok") {
  journal.push({ step: journal.length + 1, message, tone });
  if (journal.length > 36) journal = journal.slice(-36).map((event, i) => ({ ...event, step: i + 1 }));
  const items = journal.map((event) => {
    const li = document.createElement("li");
    li.textContent = event.message;
    li.dataset.tone = event.tone;
    return li;
  });
  get("#events").replaceChildren(...items);
  get("#events").scrollTop = get("#events").scrollHeight;
}

function paint() {
  get("#targetTitle").textContent = target.title;
  get("#targetState").textContent = target.state;
  get("#backup").disabled = busy || !globalThis.crypto?.subtle;
  get("#migrate").disabled = busy || !backup || target === imported;
  get("#rollback").disabled = busy || !before;
  get("#save").disabled = busy || !journal.length;
  get("#reset").disabled = busy;
  get("#tamper").disabled = busy;
  get("#failGate").disabled = busy;
}

function renderManifest() {
  if (!backup) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = 3;
    cell.textContent = "Копия ещё не создана.";
    row.append(cell);
    get("#manifest").replaceChildren(row);
    return;
  }
  const rows = Object.entries(backup).map(([name, details]) => {
    const row = document.createElement("tr");
    for (const value of [name, details.size, details.hash.slice(0, 12)]) {
      const td = document.createElement("td");
      td.textContent = value;
      row.append(td);
    }
    const code = document.createElement("code");
    code.textContent = details.hash.slice(0, 12);
    code.title = details.hash;
    row.lastElementChild.replaceChildren(code);
    return row;
  });
  get("#manifest").replaceChildren(...rows);
}

async function makeBackup() {
  const rows = await Promise.all(Object.entries(payloads).map(async ([name, value]) => [name, await sha(value)]));
  backup = Object.fromEntries(rows);
  renderManifest();
  record("Копия A готова: рассчитаны три SHA‑256.");
  status("Копия готова. Теперь можно перенести и сверить данные.", "ok");
}

async function migrate() {
  const corrupted = get("#tamper").checked;
  const failGate = get("#failGate").checked;
  for (const [name, initial] of Object.entries(payloads)) {
    const body = corrupted && name === "uploads/receipt.txt" ? initial + "!" : initial;
    const actual = await sha(body);
    if (actual.size !== backup[name].size || actual.hash !== backup[name].hash) {
      record("Контрольная сумма файла не совпала. Перенос остановлен до изменения B.", "bad");
      status("Копия повреждена. Целевой сайт не менялся.", "bad");
      return;
    }
  }
  record("Все SHA‑256 совпали. Снимок предыдущего состояния B сохранён.");
  before = target;
  target = imported;
  if (failGate) {
    record("Файлы перенесены, но контроль страницы не пройден.", "bad");
    target = before;
    before = null;
    record("Автооткат вернул прежнее состояние B.");
    status("Перенос не принят. Предыдущий сайт восстановлен.", "bad");
  } else {
    record("Три SHA‑256 совпали. В браузерной модели перенос принят.");
    status("Перенос подтверждён. При необходимости верните исходное состояние B.", "ok");
  }
}

function rollback() {
  target = before;
  before = null;
  record("Ручной откат: предыдущее состояние B восстановлено.");
  status("Приёмная площадка восстановлена из снимка.", "ok");
}

function reset() {
  target = original;
  backup = before = null;
  journal = [];
  get("#tamper").checked = get("#failGate").checked = false;
  const li = document.createElement("li");
  li.textContent = "Стенд готов к работе.";
  get("#events").replaceChildren(li);
  renderManifest();
  status("Начните с резервной копии исходного окружения.");
  paint();
}

function save() {
  const encoded = JSON.stringify({ mode: "browser-fixture", target, manifest: backup, journal }, null, 2);
  const uri = URL.createObjectURL(new Blob([encoded], { type: "application/json" }));
  const anchor = document.createElement("a");
  anchor.href = uri;
  anchor.download = "sitemove-lab-log.json";
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(uri), 1000);
}

function bind(id, action) {
  get(id).addEventListener("click", async () => {
    if (busy) return;
    busy = true;
    paint();
    try {
      await action();
    } catch (error) {
      record("Неожиданная ошибка проверки. Повторите на HTTPS или localhost.", "bad");
      if (before) { target = before; before = null; }
      status("Не удалось выполнить операцию.", "bad");
      console.error(error);
    } finally {
      busy = false;
      paint();
    }
  });
}

bind("#backup", makeBackup);
bind("#migrate", migrate);
bind("#rollback", rollback);
get("#reset").addEventListener("click", reset);
get("#save").addEventListener("click", save);
paint();
if (!globalThis.crypto?.subtle) status("Для проверки SHA‑256 откройте демо по HTTPS или с localhost.", "bad");
