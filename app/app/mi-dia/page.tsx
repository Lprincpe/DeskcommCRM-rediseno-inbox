import type { Metadata } from "next";

import { requireAuth } from "@/lib/auth/server";

import { MiDiaClient } from "./_client";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mi día" };

/**
 * MI DÍA (fork, dez/2026) — o que a pessoa precisa fazer HOJE, numa tela só:
 * clientes que responderam, tarefas do dia, conversas por cair e o atrasado.
 *
 * Não cria dado nem regra: lê as mesmas rotas do Inbox e de Tarefas, já
 * filtradas pelo que a pessoa pode ver (RLS).
 */
export default async function MiDiaPage() {
  await requireAuth();
  return <MiDiaClient />;
}
