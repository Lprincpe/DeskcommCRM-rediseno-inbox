import { chaveCurta } from "@/lib/i18n/chave-curta";
import { DICIONARIO } from "@/lib/i18n/dicionario-dados";

export const IDIOMAS_COM_COLUNA = ["es", "en"] as const;

/** A coluna de um idioma como o navegador a recebe, no formato do arquivo. */
export function colunaDe(idioma: (typeof IDIOMAS_COM_COLUNA)[number]): string {
  const vistas = new Map<string, string>();
  const coluna: Record<string, string> = {};
  for (const [frase, traducoes] of Object.entries(DICIONARIO)) {
    const texto = traducoes[idioma];
    if (texto === undefined) continue;
    const chave = chaveCurta(frase);
    const outra = vistas.get(chave);
    if (outra !== undefined) throw new Error(`chave curta repetida: "${outra}" e "${frase}"`);
    vistas.set(chave, frase);
    coluna[chave] = texto;
  }
  // Uma entrada por linha: o diff de uma frase nova é uma linha.
  return JSON.stringify(coluna, null, 0).replace(/","/g, '",\n"') + "\n";
}
