"use client";

import { useEffect } from "react";

import { definirManterNaoLida } from "@/lib/inbox/manter-nao-lida";

/** Leva a escolha da empresa, lida no servidor, para a tela. */
export function DefinirPendencia({ ligado }: { ligado: boolean }) {
  useEffect(() => definirManterNaoLida(ligado), [ligado]);
  return null;
}
