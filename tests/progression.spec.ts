import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
test("collecte simultanée dans deux onglets", async ({ page, context }) => {
  const start = Date.UTC(2026, 0, 1);
  await page.clock.setFixedTime(new Date(start));
  await page.goto("/");
  await page.getByText("Nouvelle partie").click();
  await expect(page.getByText("Explorer les jeux")).toBeVisible();
  await page.clock.setFixedTime(new Date(start + 6 * 3600000));
  const other = await context.newPage();
  await other.clock.setFixedTime(new Date(start + 6 * 3600000));
  await Promise.all([page.goto("/#/income"), other.goto("/#/income")]);
  await page.reload();
  const buttons = [page, other].map((tab) =>
    tab.getByRole("button", { name: "Collecter" }),
  );
  for (const b of buttons) await expect(b).toBeEnabled();
  await Promise.all(
    buttons.map((b) =>
      b.evaluate((el) => {
        if (el instanceof HTMLButtonElement) el.click();
      }),
    ),
  );
  for (const tab of [page, other]) {
    await expect(tab.locator(".wallet")).toContainText("600,00");
    await tab.goto("/#/settings");
    await expect(tab.getByText(/Révision 1/)).toBeVisible();
  }
});
for (const width of [360, 768, 1440, 1920]) {
  test("progression " + width, async ({ page }) => {
    test.setTimeout(80000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("dialog", (d) => d.accept());
    await page.setViewportSize({ width, height: width === 360 ? 800 : 1024 });
    const shot = async (name: string) => {
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await page.screenshot({
        path: "test-results/" + name + "-" + width + ".png",
        animations: "disabled",
        fullPage: true,
      });
    };
    const start = Date.UTC(2026, 0, 1);
    await page.clock.setFixedTime(new Date(start));
    await page.goto("/");
    await page.getByText("Nouvelle partie").click();
    await expect(page.getByText("Explorer les jeux")).toBeVisible();
    await page.goto("/#/settings");
    const dl = page.waitForEvent("download");
    await page.getByText("Exporter").click();
    const json: unknown = JSON.parse(
      await readFile(await (await dl).path(), "utf8"),
    );
    if (!json || typeof json !== "object") throw Error("Export invalide");
    const fixture = { ...json, rngState: 0 };
    await page.locator("input").setInputFiles({
      name: "fixture.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(fixture)),
    });
    await expect(page.getByText(/Révision 1/)).toBeVisible();
    await page.goto("/#/games/J01");
    await page.getByText("Lancer les dés").click();
    await expect(page.locator(".verdict")).toContainText("Victoire");
    await page.clock.setFixedTime(new Date(start + 13 * 3600000));
    await page.goto("/#/gacha");
    await expect(page.locator(".summon")).toBeVisible();
    await shot("gacha");
    await page.getByRole("button", { name: /^Tirer ×1 ·/ }).click();
    await expect(page.locator(".reveal")).toContainText("Doublon +1");
    await page.locator(".reveal a").click();
    await page.getByRole("button", { name: /Améliorer/ }).click();
    await expect(page.locator(".profile")).toContainText("Niveau 2");
    await page.getByText("Équiper Nuit étoilée").click();
    await expect(page.locator(".profile .night")).toBeVisible();
    await page.reload();
    await expect(page.locator(".profile .night")).toBeVisible();
    await shot("fiche");
    await page.goto("/#/gallery");
    await page.getByRole("button", { name: /Nuit étoilée/ }).click();
    await expect(page.locator(".profile")).toContainText("Nuit étoilée");
    await shot("galerie");
    await page.goto("/#/collection");
    await page.getByLabel("Possession").selectOption("yes");
    await expect(page.locator(".collector")).toHaveCount(3);
    await shot("collection");
    await page.goto("/#/income");
    await expect(page.locator(".fund h3")).toHaveText("200 pièces");
    await expect(page.getByText("Collecter", { exact: true })).toBeEnabled();
    await shot("revenus");
    await page.getByText("Collecter", { exact: true }).click();
    await expect(page.locator(".wallet")).toContainText("410,50");
    await expect(page.getByText("Collecter", { exact: true })).toBeDisabled();
    expect(errors).toEqual([]);
  });
}
