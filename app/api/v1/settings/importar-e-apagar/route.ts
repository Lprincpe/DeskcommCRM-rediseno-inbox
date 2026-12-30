/**
 * GET — a pessoa logada pode importar listas e apagar em massa? A tela usa para
 * não oferecer botão que o servidor recusaria.
 */
import { randomUUID } from "node:crypto";

import { ok } from "@/lib/api/wrappers";
import { requireRole } from "@/lib/auth/require-role";
import { roleAtLeast } from "@/lib/auth/types";
import { lerImportarEApagar } from "@/lib/organizacao/importar-e-apagar";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  const requestId = randomUUID();
  const authz = await requireRole("viewer", { requestId, resource: "organizations" });
  if (!authz.ok) return authz.response;
  const allowed =
    roleAtLeast(authz.org.role, "manager") ||
    (roleAtLeast(authz.org.role, "agent") &&
      (await lerImportarEApagar(await createClient(), authz.org.orgId)));
  return ok({ allowed }, { requestId });
}
