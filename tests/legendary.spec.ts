import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
for (const width of [360, 768, 1440, 1920]) {
  test("salons légendaires " + width, async ({ page }) => {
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
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    await page.goto("/");
    await button("Nouvelle partie").click();
    await page.getByText("Explorer les jeux").click();
    await expect(page.locator("a.game")).toHaveCount(8);
    await shot("catalogue");
    await page.getByText("Roue des fortunes").click();
    await expect(button("Partie")).toBeDisabled();
    await button("Tourner la roue").click();
    await expect(page.locator(".verdict")).toContainText("Secteur");
    await expect(page.locator(".wallet")).toContainText("500,00");
    await shot("roue");
    await page.goto("/#/games/J06");
    await button("10").click();
    await button("Tirer le nombre").click();
    await expect(page.locator(".digits strong").first()).toHaveText("10");
    await expect(page.locator(".verdict")).toContainText("Écart final");
    await shot("nombre");
    await page.goto("/#/games/J08");
    await button("Tirer trois cartes").click();
    await expect(page.locator(".verdict")).toContainText("Cartes physiques");
    await shot("poker");
    await page.goto("/#/settings");
    const dl = page.waitForEvent("download");
    await button("Exporter").click();
    const file: unknown = JSON.parse(
      await readFile(await (await dl).path(), "utf8"),
    );
    if (
      !file ||
      typeof file !== "object" ||
      !("owned" in file) ||
      typeof file.owned !== "object"
    )
      throw Error();
    const fixture = {
      ...file,
      rngState: 42,
      owned: { ...file.owned, calista: { level: 1, copies: 0 } },
    };
    await page
      .locator("input")
      .setInputFiles({
        name: "fixture.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(fixture)),
      });
    await expect(page.getByText(/Révision 1/)).toBeVisible();
    await page.goto("/#/games/J07");
    await expect(button("Partie")).toBeEnabled();
    await button("Préparer les coffres").click();
    await expect(page.locator(".vaults button")).toHaveCount(3);
    await page.reload();
    await expect(page.locator(".vaults strong")).toHaveText(["?", "?", "?"]);
    await expect(page.locator(".wallet")).toContainText("490,00");
    await shot("coffres");
    await page.goto("/#/");
    await page.locator(".resume").click();
    await page.locator(".vaults button").last().dblclick();
    await expect(page.locator(".verdict")).toContainText("Coffre 3 choisi");
    const wallet = await page.locator(".wallet").innerText();
    await page.reload();
    await expect(page.locator(".verdict")).toContainText("Coffre 3 choisi");
    expect(await page.locator(".wallet").innerText()).toBe(wallet);
    await page.goto("/#/settings");
    await expect(page.getByText(/Révision 3/)).toBeVisible();
    expect(errors).toEqual([]);
  });
}
