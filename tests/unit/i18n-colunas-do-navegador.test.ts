import { readFileSync } from "node:fs";
import { join } from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import { colunaDe, IDIOMAS_COM_COLUNA } from "@/scripts/i18n/colunas";

afterEach(() => {
  vi.doUnmock("#dicionario");
  vi.resetModules();
});

describe("a coluna que o navegador baixa", () => {
  it.each(IDIOMAS_COM_COLUNA)("%s está em dia com o dicionário (pnpm i18n:colunas)", (idioma) => {
    const gravada = readFileSync(join(process.cwd(), `lib/i18n/colunas/${idioma}.json`), "utf8");
    // Sem `toBe`: a diferença de 1 MB no relatório não ajuda ninguém.
    expect(gravada.replace(/\r\n/g, "\n") === colunaDe(idioma)).toBe(true);
  });

  it("sem o dicionário embutido, traduz pela coluna baixada", async () => {
    vi.resetModules();
    vi.doMock("#dicionario", () => import("@/lib/i18n/dicionario-dados.navegador"));
    const { traduzir } = await import("@/lib/i18n/dicionario");
    const { carregarCatalogo, catalogoPronto } = await import("@/lib/i18n/catalogos");

    expect(catalogoPronto("es")).toBe(false);
    expect(traduzir("Roteiro principal", "es")).toBe("Roteiro principal");
    await carregarCatalogo("es");
    expect(catalogoPronto("es")).toBe(true);
    expect(traduzir("Roteiro principal", "es")).toBe("Guion principal");
  });
});
