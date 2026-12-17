import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";

const backup = (page) => page.getByRole("button", { name: "Сделать копию" });
const move = (page) => page.getByRole("button", { name: "Перенести и проверить" });
const undo = (page) => page.getByRole("button", { name: "Откатить перенос" });
const status = (page) => page.getByRole("status");
const site = (page) => page.locator("#targetTitle");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Перенос с планом\u00a0отката.");
});

test("copies file hashes, migrates, exports evidence and rolls back manually", async ({ page }) => {
  await expect(move(page)).toBeDisabled();
  await expect(undo(page)).toBeDisabled();
  await backup(page).click();
  await expect(page.getByRole("row")).toHaveCount(4);
  await expect(page.locator("code").first()).toHaveText(/^[0-9a-f]{12}$/);
  await move(page).click();
  await expect(status(page)).toContainText("Перенос подтверждён");
  await expect(site(page)).toHaveText("Полевой журнал");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Скачать журнал JSON" }).click();
  const download = await downloadPromise;
  const data = JSON.parse(await readFile(await download.path(), "utf8"));
  expect(download.suggestedFilename()).toBe("sitemove-lab-log.json");
  expect(data.mode).toBe("browser-fixture");
  expect(data.manifest["uploads/receipt.txt"].hash).toMatch(/^[a-f0-9]{64}$/);
  expect(data.target.state).toBe("Перенос подтверждён");
  await undo(page).click();
  await expect(status(page)).toContainText("Приёмная площадка восстановлена");
  await expect(site(page)).toHaveText("Приёмная площадка");
});

test("corruption is rejected before target mutation, retry succeeds", async ({ page }) => {
  await backup(page).click();
  await page.getByLabel("Повредить копию").check();
  await move(page).click();
  await expect(status(page)).toContainText("Целевой сайт не менялся");
  await expect(site(page)).toHaveText("Приёмная площадка");
  await expect(undo(page)).toBeDisabled();
  await page.getByLabel("Повредить копию").uncheck();
  await move(page).click();
  await expect(status(page)).toContainText("Перенос подтверждён");
});

test("failed post-move verification triggers automatic rollback and reset", async ({ page }) => {
  await backup(page).click();
  await page.getByLabel("Сбой проверки после переноса").check();
  await move(page).click();
  await expect(status(page)).toContainText("Предыдущий сайт восстановлен");
  await expect(site(page)).toHaveText("Приёмная площадка");
  await expect(page.getByText("Автооткат вернул прежнее состояние B.")).toBeVisible();
  await expect(undo(page)).toBeDisabled();
  await page.getByRole("button", { name: "Сбросить демо" }).click();
  await expect(page.getByRole("cell", { name: "Копия ещё не создана." })).toBeVisible();
  await expect(move(page)).toBeDisabled();
});

test("report link, responsive width, and baseline accessibility", async ({ page }) => {
  const issues = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(issues.violations).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
  await page.getByRole("link", { name: "Пример отчёта" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Отчёт о переносе WordPress");
  await expect(page.getByText("Демонстрационный отчёт", { exact: false })).toBeVisible();
  await page.getByRole("link", { name: "К стенду" }).click();
  await expect(backup(page)).toBeVisible();
});
