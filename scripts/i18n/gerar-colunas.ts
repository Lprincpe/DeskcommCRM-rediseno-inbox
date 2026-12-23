/** Grava `lib/i18n/colunas/<idioma>.json`. Rode depois de mexer no dicionário. */
import { mkdirSync, writeFileSync } from "node:fs";

import { colunaDe, IDIOMAS_COM_COLUNA } from "./colunas";

mkdirSync("lib/i18n/colunas", { recursive: true });
for (const idioma of IDIOMAS_COM_COLUNA) {
  writeFileSync(`lib/i18n/colunas/${idioma}.json`, colunaDe(idioma));
}
