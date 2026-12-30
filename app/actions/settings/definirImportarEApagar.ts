"use server";

/**
 * Libera ou fecha para o atendente a importação de listas e o apagar em massa.
 * A regra mora em `lib/organizacao/importar-e-apagar.ts`.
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
import { comImportarEApagar } from "@/lib/organizacao/importar-e-apagar";
import { createAdminClient } from "@/lib/supabase/admin";

export type ResultadoImportarEApagar =
  | { ok: true }
  | {
      ok: false;
      error: "validation_failed" | "unauthenticated" | "forbidden_tenant" | "forbidden_role" | "mfa_required" | "erro_ao_gravar";
    };

export async function definirImportarEApagar(liberar: boolean): Promise<ResultadoImportarEApagar> {
  const entrada = z.boolean().safeParse(liberar);
  if (!entrada.success) return { ok: false, error: "validation_failed" };

  const user = await loadAuthUser();
  if (!user) return { ok: false, error: "unauthenticated" };
  if (supportWriteError(user.support)) return { ok: false, error: "forbidden_role" };
  const org = await resolveActiveOrg(user);
  if (!org) return { ok: false, error: "forbidden_tenant" };
  if (!podeAdministrarEmpresa(user, org)) return { ok: false, error: "forbidden_role" };
  if (await mfaEmDivida()) return { ok: false, error: "mfa_required" };

  const admin = createAdminClient();
  const { data: atual, error: erroLeitura } = await admin
    .from("organizations")
    .select("settings")
    .eq("id", org.orgId)
    .maybeSingle();
  if (erroLeitura) return { ok: false, error: "erro_ao_gravar" };

  const { error } = await admin
    .from("organizations")
    .update({ settings: comImportarEApagar(atual?.settings, entrada.data) })
    .eq("id", org.orgId);
  if (error) return { ok: false, error: "erro_ao_gravar" };

  await audit({
    action: "permissions.bulk_import_delete_updated",
    actorUserId: user.id,
    organizationId: org.orgId,
    resourceType: "organization",
    resourceId: org.orgId,
    metadata: { liberado_para_atendente: entrada.data },
  });

  revalidatePath("/app/settings/security");
  return { ok: true };
}
