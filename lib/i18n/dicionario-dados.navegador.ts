/**
 * O par de `dicionario-dados.ts` para o navegador: nenhum texto embutido, só
 * como buscar a coluna de cada idioma (gerada por `pnpm i18n:colunas`).
 */
import type { CarregadoresDeColuna } from "./chave-curta";
import type { Idioma } from "./idiomas";

export const DICIONARIO: Record<string, Partial<Record<Exclude<Idioma, "pt-BR">, string>>> = {};

export const CARREGADORES_DE_COLUNA: CarregadoresDeColuna = {
  es: () => import("./colunas/es.json"),
  en: () => import("./colunas/en.json"),
};
