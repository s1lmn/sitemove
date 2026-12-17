import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";

const url = "http://127.0.0.1:4175";
const server = spawn("python3", ["-m", "http.server", "4175", "--bind", "127.0.0.1", "--directory", "docs"], { stdio: "ignore" });
let browser;
try {
  for (let i = 0; i < 80; i++) {
    try { if ((await fetch(url)).ok) break; } catch {}
    if (i === 79) throw new Error("Cannot reach local demo server");
    await new Promise((resolve) => setTimeout(resolve, 125));
  }
  await mkdir("docs/screenshots", { recursive: true });
  const executablePath = process.env.CHROMIUM_EXECUTABLE;
  browser = await chromium.launch(executablePath ? { executablePath } : {});
  for (const screen of [
    { file: "migration-confirmed.png", width: 1440, height: 950 },
    { file: "mobile-rollback.png", width: 390, height: 844 },
  ]) {
    const page = await browser.newPage({ viewport: { width: screen.width, height: screen.height }, deviceScaleFactor: 1 });
    await page.goto(url);
    await page.getByRole("button", { name: "Сделать копию" }).click();
    if (screen.width < 500) await page.getByLabel("Сбой проверки после переноса").check();
    await page.getByRole("button", { name: "Перенести и проверить" }).click();
    const expected = screen.width < 500 ? "Предыдущий сайт восстановлен" : "Перенос подтверждён";
    await page.waitForFunction((text) => document.querySelector("#result").textContent.includes(text), expected);
    await page.screenshot({ path: "docs/screenshots/" + screen.file, fullPage: true });
    await page.close();
  }
} finally {
  await browser?.close();
  server.kill();
}
