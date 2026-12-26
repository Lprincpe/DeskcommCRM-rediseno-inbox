import type { Metadata } from "next";

import { loadAuthUser } from "@/lib/auth/server";
import { traduzir } from "@/lib/i18n/dicionario";
import { IDIOMA_PADRAO } from "@/lib/i18n/idiomas";

type Tradutor = (texto: string) => string;

/** O título da aba do navegador no idioma de quem está olhando. */
export function tituloDaTela(escolher: (t: Tradutor) => string): () => Promise<Metadata> {
  return async () => {
    const usuario = await loadAuthUser();
    const t = (texto: string) => traduzir(texto, usuario?.idioma ?? IDIOMA_PADRAO);
    return { title: escolher(t) };
  };
}
