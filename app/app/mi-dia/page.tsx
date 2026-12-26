import { tituloDaTela } from "@/lib/i18n/titulo";
import { orgTemAutomatico } from "@/lib/ai/agents/org-tem-automatico";
import { requireAuth, resolveActiveOrg } from "@/lib/auth/server";
import { comandosDaFila } from "@/lib/inbox/comando-da-conversa";
import { createClient } from "@/lib/supabase/server";

import { MiDiaClient } from "./_client";

export const dynamic = "force-dynamic";
// Voltar a esta tela em até 3 min reaproveita o que já veio; os dados são pedidos pelo navegador.
export const unstable_dynamicStaleTime = 180;
export const generateMetadata = tituloDaTela((t) => t("Meu dia"));

/**
 * MI DÍA (fork, dez/2026) — o que a pessoa precisa fazer HOJE, numa tela só:
 * clientes que responderam, tarefas do dia, conversas por cair e o atrasado.
 *
 * Não cria dado nem regra: lê as mesmas rotas do Inbox e de Tarefas, já
 * filtradas pelo que a pessoa pode ver (RLS).
 */
export default async function MiDiaPage() {
  const activeOrg = await resolveActiveOrg(await requireAuth());
  // A mesma regra da aba Fila do Inbox: quem espera uma pessoa e não tem dono.
  const automatico = activeOrg ? await orgTemAutomatico(await createClient(), activeOrg.orgId) : undefined;
  return <MiDiaClient comandosFila={comandosDaFila(automatico).join(",")} />;
}
