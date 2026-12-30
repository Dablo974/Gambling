import { test, expect } from "@playwright/test";
for (const [width, height] of [
  [360, 800],
  [768, 1024],
  [1440, 900],
  [1920, 1080],
]) {
  test("hall " + width, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.getByText("Nouvelle partie").click();
    await expect(page.locator(".wallet")).toContainText("500,00");
    await page.reload();
    await expect(page.getByText("Explorer les jeux")).toBeVisible();
    await page.screenshot({
      path: "test-results/hall-" + width + ".png",
      fullPage: true,
    });
    for (const path of [
      "/",
      "/games",
      "/collection",
      "/settings",
      "/gallery",
      "/income",
      "/gacha",
      "/games/J01",
      "/collection/lune",
    ]) {
      await page.goto("/#" + path);
      await page.waitForTimeout(70);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
    expect(errors).toEqual([]);
  });
}
test("import, conflit entre onglets et secours", async ({ page, context }) => {
  await page.goto("/");
  await page.getByText("Nouvelle partie").click();
  await expect(page.getByText("Explorer les jeux")).toBeVisible();
  await page.goto("/#/settings");
  const dl = page.waitForEvent("download");
  await page.getByText("Exporter").click();
  const file = await (await dl).path();
  const other = await context.newPage();
  await other.goto("/#/settings");
  await expect(other.getByText("Exporter")).toBeVisible();
  const input = page.locator("input");
  await input.setInputFiles({
    name: "bad.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await expect(page.getByRole("status")).toContainText("invalide");
  const prompt = page.waitForEvent("dialog");
  const pending = input.setInputFiles(file);
  const dialog = await prompt;
  other.once("dialog", (d) => d.accept());
  await other.locator("input").setInputFiles(file);
  await expect(other.getByText(/Révision 1/)).toBeVisible();
  await dialog.accept();
  await pending;
  await expect(page.getByRole("status")).toContainText("autre onglet");
  await expect(page.getByText(/Révision 1/)).toBeVisible();
  const backup = page.waitForEvent("download");
  await page.getByText("Télécharger").click();
  expect((await backup).suggestedFilename()).toBe("astra-secours.json");
});
