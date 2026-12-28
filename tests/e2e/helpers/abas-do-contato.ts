/**
 * A FICHA DO CONTATO EM DESPLEGABLES — abrir antes de ler o bloco.
 *
 * As quatro abas (#5472) deram lugar a seções que abrem e fecham. Os nomes
 * continuam para as specs não mudarem: "abrir a aba" agora é o gesto que a
 * pessoa faz — expandir o painel, ver a ficha toda e abrir as seções.
 */
import { expect, type Page, type Locator } from "@playwright/test";
import type { AbaDoContato } from "@/lib/inbox/abas-do-contato";
import type { IdModuloDaLateral } from "@/lib/inbox/modulos-da-lateral";

export function painelDaAba(page: Page, _aba: AbaDoContato): Locator {
  return page.locator('[data-testid="inbox-desplegables-do-contato"]:visible');
}

export function painelDoBloco(page: Page, _bloco: IdModuloDaLateral): Locator {
  return painelDaAba(page, "resumo" as AbaDoContato);
}

/** Abaixo de 1536 px o painel nasce recolhido para quem nunca escolheu. */
export async function expandirPainelDoContato(page: Page): Promise<void> {
  const botao = page.locator('[data-testid="inbox-recolher-painel"]:visible');
  // Os desplegables moram em «Mais», que nasce fechado.
  const mais = page.locator('[data-testid="inbox-mais-do-painel"]:visible');
  const ficha = page.locator('[data-testid="inbox-desplegables-do-contato"]:visible');
  await expect(botao.or(mais).first()).toBeVisible({ timeout: 60_000 });
  // O recolhimento automático acontece num efeito, depois da primeira pintura.
  await expect(async () => {
    if ((await botao.count()) && (await botao.getAttribute("aria-expanded")) === "false") {
      await botao.click();
    }
    if ((await mais.count()) && (await mais.getAttribute("aria-expanded")) === "false") {
      await mais.click();
    }
    await expect(ficha).toHaveCount(1, { timeout: 2_000 });
  }).toPass({ timeout: 30_000 });
}

export async function abrirAbaDoContato(page: Page, aba: AbaDoContato): Promise<void> {
  await expandirPainelDoContato(page);
  const verTudo = page.locator('[data-testid="inbox-ver-toda-a-ficha"]:visible');
  if (await verTudo.count()) await verTudo.click();

  const fechadas = painelDaAba(page, aba).locator('li > button[aria-expanded="false"]');
  while (await fechadas.count()) await fechadas.first().click();
}

export async function abrirAbaDoBloco(page: Page, bloco: IdModuloDaLateral): Promise<void> {
  await abrirAbaDoContato(page, "resumo" as AbaDoContato);
  await expect(page.locator(`[data-modulo="${bloco}"]`).first()).toBeAttached();
}

/** No computador os filtros abrem pelo ícone ao lado da busca; no celular, pela gaveta. */
export async function abrirFiltros(page: Page): Promise<void> {
  const icone = page.locator('[data-testid="alternar-filtros"]:visible').first();
  await expect(icone).toBeVisible({ timeout: 60_000 });
  if ((await icone.getAttribute("aria-expanded")) === "false") await icone.click();
}

/** Aba do Inbox: na coluna estreita a que não cabe na linha mora no menu «Mais». */
export async function abrirAbaDoInbox(page: Page, nome: RegExp): Promise<void> {
  const menu = page.locator('[data-testid="menu-das-abas"]:visible');
  const aba = page.getByRole("tab", { name: nome }).first();
  await expect(menu.or(aba).first()).toBeVisible({ timeout: 60_000 });
  if (await aba.isVisible()) {
    await aba.click();
    return;
  }
  await menu.click();
  await page.getByRole("menuitemradio", { name: nome }).click();
}
