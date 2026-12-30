"use client";

import { useEffect, useState } from "react";

import { apiClient } from "@/lib/api/client";
import { roleAtLeast, type Role } from "@/lib/auth/types";

/**
 * A tela pergunta só quando a resposta não é óbvia: gerente sempre pode, quem só
 * lê nunca. Sem resposta ainda (ou com erro), o botão fica escondido.
 */
export function usePodeImportarEApagar(role: Role | null | undefined): boolean {
  const atendente = role === "agent";
  const [liberado, setLiberado] = useState(false);
  useEffect(() => {
    if (!atendente) return;
    let vivo = true;
    void (async () => {
      try {
        const r = await apiClient.get<{ data: { allowed: boolean } }>("/api/v1/settings/importar-e-apagar");
        if (vivo) setLiberado(r.data.allowed === true);
      } catch {
        // fica escondido; o servidor é quem decide de qualquer forma
      }
    })();
    return () => {
      vivo = false;
    };
  }, [atendente]);
  return roleAtLeast(role, "manager") || (atendente && liberado);
}
