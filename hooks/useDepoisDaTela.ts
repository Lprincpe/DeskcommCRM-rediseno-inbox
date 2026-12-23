"use client";
import { useEffect, useState } from "react";

/** Nos testes não há o que aliviar, e a espera só os faria estourar o prazo. */
const ESPERA_MS = process.env.NODE_ENV === "test" ? 0 : 2000;

/**
 * `false` enquanto a tela abre. Serve de `enabled` para o que é selo, aviso ou
 * rodapé: essas consultas saíam junto com a lista e as mensagens, e o servidor
 * (2 núcleos) atendia todas devagar.
 */
export function useDepoisDaTela(ms: number = ESPERA_MS): boolean {
  const [passou, setPassou] = useState(false);
  useEffect(() => {
    if (ms === 0) return;
    const id = setTimeout(() => setPassou(true), ms);
    return () => clearTimeout(id);
  }, [ms]);
  return ms === 0 || passou;
}
