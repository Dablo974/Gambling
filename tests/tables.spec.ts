import { test, expect } from "@playwright/test";
for (const width of [360, 768, 1440, 1920]) {
  test("nouveaux jeux " + width, async ({ page }) => {
    test.setTimeout(60000);
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width, height: width === 360 ? 800 : 1024 });
    const btn = (name: string) =>
      page.getByRole("button", { name, exact: true });
    const shot = async (id: string) => {
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await page.screenshot({
        path: "test-results/" + id + "-" + width + ".png",
        animations: "disabled",
        fullPage: true,
      });
    };
    await page.goto("/");
    await btn("Nouvelle partie").click();
    await expect(page.getByText("Explorer les jeux")).toBeVisible();
    await page.getByText("Pile ou face").click();
    await btn("Face").click();
    await btn("Lancer la pièce").click();
    await expect(page.locator(".verdict")).toContainText("Prédiction · face");
    await shot("piece");
    await page.getByText("Retour au hall").click();
    await page.getByText("Carte supérieure").click();
    await btn("25,00").click();
    await btn("Distribuer").click();
    const cards = page.locator(".hand");
    await expect(cards.locator("button")).toHaveText(["?", "?"]);
    const hand = await cards.innerText(),
      balance = await page.locator(".wallet").innerText();
    await page.reload();
    await expect(cards.locator("button")).toHaveText(["?", "?"]);
    expect(await cards.innerText()).toBe(hand);
    expect(await page.locator(".wallet").innerText()).toBe(balance);
    await expect(btn("25,00")).toHaveAttribute("aria-pressed", "true");
    await shot("donne");
    await page.getByText("Retour au hall").click();
    await page.locator(".resume").click();
    await btn("Choisir la carte 2").dblclick();
    await expect(page.locator(".verdict")).toContainText("Carte 2 choisie");
    await shot("cartes");
    await page.goto("/#/settings");
    await expect(page.getByText(/Révision 3/)).toBeVisible();
    const final = await page.locator(".wallet").innerText();
    await page.goto("/#/games");
    await page.getByText("Triple Dice").click();
    await expect(btn("Partie")).toBeDisabled();
    await btn("Lancer les dés").click();
    await expect(page.locator(".verdict")).toContainText("Score");
    expect(await page.locator(".wallet").innerText()).toBe(final);
    await shot("triple");
    expect(errors).toEqual([]);
  });
}
