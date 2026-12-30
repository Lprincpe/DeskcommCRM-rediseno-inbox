/**
 * A recusa de servidor da regra de `importar-e-apagar.ts`.
 *
 * Vale para a PESSOA na tela. Token de integração segue a régua própria dele
 * (escopo e papel do token), que não muda aqui.
 */
import type { AuthDual } from "@/lib/api/auth-dual";
import { fail } from "@/lib/api/wrappers";
import { audit } from "@/lib/audit";
import { roleAtLeast } from "@/lib/auth/types";
import { traduzir } from "@/lib/i18n/dicionario";
import { IDIOMA_PADRAO } from "@/lib/i18n/idiomas";

import { lerImportarEApagar } from "./importar-e-apagar";

export async function recusaDeImportarEApagar(
  authz: Extract<AuthDual, { ok: true }>,
  { requestId, resource }: { requestId: string; resource: string },
): Promise<Response | null> {
  if (authz.via !== "session") return null;
  if (roleAtLeast(authz.papelDaSessao, "manager")) return null;
  if (await lerImportarEApagar(authz.supabase, authz.organizationId)) return null;

  void audit({
    action: "authz.denied",
    actorUserId: authz.actor.id,
    organizationId: authz.organizationId,
    resourceType: resource,
    requestId,
    metadata: { required_role: "manager", effective_role: authz.papelDaSessao ?? null },
  });
  return fail(
    "forbidden_role",
    traduzir("Só um gerente pode importar ou apagar vários de uma vez.", authz.idioma ?? IDIOMA_PADRAO),
    403,
    { requestId },
  );
}
