"use client";

/**
 * DESENHAR EM PARTES: a primeira pintura leva só o que aparece, e o resto entra
 * numa transição, que o React fatia e deixa o toque passar no meio. No Inbox,
 * desenhar as 50 linhas de uma vez travava a tela ao abrir.
 *
 * Em teste tudo sai de uma vez (mesmo critério de `useDepoisDaTela`).
 */
import { startTransition, useEffect, useState } from "react";

export const PRIMEIRAS_LINHAS = 12;

export function useLinhasEmPartes(total: number, primeiras = PRIMEIRAS_LINHAS): number {
  const [tudo, setTudo] = useState(() => process.env.NODE_ENV === "test");
  useEffect(() => {
    if (!tudo && total > primeiras) startTransition(() => setTudo(true));
  }, [tudo, total, primeiras]);
  return tudo ? total : Math.min(total, primeiras);
}
