import { expect, type Locator, type Page } from "@playwright/test";

/**
 * A ação do cabeçalho da conversa, onde ela estiver: o cabeçalho é de uma linha
 * só, e o que não cabe mora no menu ⋯ com o mesmo `data-testid` mais «-menu».
 * Devolve o controle à vista (deixando o menu aberto quando é lá que ele está).
 */
export async function acaoDoChat(page: Page, testid: string): Promise<Locator> {
  const naBarra = page.getByTestId(testid);
  const noMenu = page.getByTestId(`${testid}-menu`);
  await expect(async () => {
    if ((await naBarra.isVisible()) || (await noMenu.isVisible())) return;
    await page.keyboard.press("Escape");
    await page.getByTestId("menu-de-acoes").click({ timeout: 2_000 });
    await expect(noMenu).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 60_000 });
  return (await naBarra.isVisible()) ? naBarra : noMenu;
}

/** Só confere que a ação é oferecida, e fecha o menu depois. */
export async function esperarAcaoDoChat(page: Page, testid: string): Promise<void> {
  await expect(await acaoDoChat(page, testid)).toBeVisible();
  await page.keyboard.press("Escape");
}
