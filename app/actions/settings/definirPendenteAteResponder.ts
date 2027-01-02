"use server";

/**
 * Liga ou desliga, para a empresa, "a conversa fica não lida até alguém
 * responder". A regra mora em `lib/inbox/manter-nao-lida.ts`.
 *
 * ⚠️ SERVICE ROLE com `organization_id` de `resolveActiveOrg`, nunca de
 * argumento: pelo client de sessão o UPDATE em `organizations` casa zero linhas.
 */
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { audit } from "@/lib/audit";
import { loadAuthUser, mfaEmDivida, resolveActiveOrg } from "@/lib/auth/server";
import { podeAdministrarEmpresa } from "@/lib/auth/pode-administrar-empresa";
import { supportWriteError } from "@/lib/impersonate/support";
import { comPendenteAteResponder } from "@/lib/inbox/manter-nao-lida";
import { createAdminClient } from "@/lib/supabase/admin";

export async function definirPendenteAteResponder(ligado: boolean): Promise<{ ok: boolean }> {
  const entrada = z.boolean().safeParse(ligado);
  if (!entrada.success) return { ok: false };

  const user = await loadAuthUser();
  if (!user || supportWriteError(user.support)) return { ok: false };
  const org = await resolveActiveOrg(user);
  if (!org || !podeAdministrarEmpresa(user, org) || (await mfaEmDivida())) return { ok: false };

  const admin = createAdminClient();
  const { data: atual, error: erroLeitura } = await admin
    .from("organizations")
    .select("settings")
    .eq("id", org.orgId)
    .maybeSingle();
  if (erroLeitura) return { ok: false };
  const { error } = await admin
    .from("organizations")
    .update({ settings: comPendenteAteResponder(atual?.settings, entrada.data) })
    .eq("id", org.orgId);
  if (error) return { ok: false };

  await audit({
    action: "inbox.pending_until_reply_updated",
    actorUserId: user.id,
    organizationId: org.orgId,
    resourceType: "organization",
    resourceId: org.orgId,
    metadata: { ligado: entrada.data },
  });
  revalidatePath("/app", "layout");
  return { ok: true };
}
