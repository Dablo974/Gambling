import { test, expect } from "@playwright/test";
for (const width of [360, 768, 1440, 1920]) {
  test("duel complet " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 360 ? 800 : 1024 });
    await page.goto("/");
    await page.getByText("Nouvelle partie").click();
    await expect(page.getByText("Explorer les jeux")).toBeVisible();
    await page.getByText("Duel de dés").click();
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    await button("Ajouter Iris").click();
    await button("Ajouter Nora").click();
    await button("Monter Nora").click();
    await expect(page.locator(".chosen strong").first()).toHaveText("1. Nora");
    await button("25,00").click();
    await button("Lancer les dés").dblclick();
    await expect(page.locator(".ledger")).toContainText("25,00");
    const wallet = await page.locator(".wallet").innerText();
    const result = await page.locator(".verdict").innerText();
    await page.reload();
    await expect(page.locator(".ledger")).toBeVisible();
    expect(await page.locator(".wallet").innerText()).toBe(wallet);
    expect(await page.locator(".verdict").innerText()).toBe(result);
    await expect(page.locator(".chosen strong").first()).toHaveText("1. Nora");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.screenshot({
      path: "test-results/duel-" + width + ".png",
      fullPage: true,
    });
    await button("Entraînement").click();
    await button("50,00").click();
    await button("Lancer les dés").click();
    await expect(page.locator(".ledger")).toBeVisible();
    expect(await page.locator(".wallet").innerText()).toBe(wallet);
    await button("Partie").click();
    await expect(button("25,00")).toHaveAttribute("aria-pressed", "true");
    await button("Retirer Iris").click();
    await button("Rejouer").click();
    await expect(page.locator(".notes details").first()).not.toContainText(
      "Iris",
    );
    await page.getByRole("link", { name: "Retour au hall" }).click();
    await page.goto("/#/settings");
    await expect(page.getByText(/Révision 2/)).toBeVisible();
  });
}
