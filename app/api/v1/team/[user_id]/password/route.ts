/**
 * POST /api/v1/team/[user_id]/password — quem administra define a senha de um
 * membro que não consegue entrar (instalação sem SMTP não tem recuperação por
 * e-mail). `exigir_troca` (padrão true) obriga a pessoa a criar a própria no
 * próximo acesso; com false a senha definida continua valendo.
 *
 * A senha nunca é logada nem auditada. Fica guardada cifrada
 * (`lib/auth/senha-visivel.ts`) e só o dono da instalação a consulta, pelo GET.
 */
import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";

import { ok, fail } from "@/lib/api/wrappers";
import { ApiError } from "@/lib/api/types";
import { checkRateLimit } from "@/lib/ai/dispatcher/rate-limit";
import { audit, isServiceRoleConfigured } from "@/lib/audit";
import { invalidarUsuario } from "@/lib/auth/cache-curto";
import { podeCriarPessoaComSenha } from "@/lib/auth/criar-pessoa-com-senha";
import { liberarBloqueioProgressivo } from "@/lib/auth/rate-limit";
import { requireRole } from "@/lib/auth/require-role";
import { abrirSenha, CHAVE_DA_SENHA_VISIVEL, cifrarSenha } from "@/lib/auth/senha-visivel";
import { escreveComoPlatformAdmin } from "@/lib/auth/types";
import { traduzir } from "@/lib/i18n/dicionario";
import { requireSupportWrite } from "@/lib/impersonate/support";
import { logger } from "@/lib/logger";
import { definirSenhaSchema, validateRequest } from "@/lib/schemas";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

const TETO_POR_ORG = 20;
const JANELA_SEGUNDOS = 3600;

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ user_id: string }> },
): Promise<Response> {
  const supportDenied = await requireSupportWrite();
  if (supportDenied) return supportDenied;

  const requestId = randomUUID();
  const { user_id: targetUserId } = await ctx.params;

  const authz = await requireRole("admin", { requestId, resource: "team" });
  if (!authz.ok) return authz.response;
  const { user: authUser, org: activeOrg } = authz;
  const t = (texto: string) => traduzir(texto, authUser.idioma);
  const recusa = () =>
    fail("state_conflict", t("Não é possível definir a senha desta pessoa por aqui."), 409, {
      requestId,
    });

  if (targetUserId === authUser.id) return recusa();

  if (!isServiceRoleConfigured()) {
    return fail("internal_error", t("Serviço indisponível no momento."), 503, { requestId });
  }
  const admin = createAdminClient();

  // Mesma régua de criar a pessoa com senha: a senha é da instalação inteira.
  if (!(await podeCriarPessoaComSenha(authUser, admin))) return recusa();

  const teto = await checkRateLimit(`equipe:definir-senha:${activeOrg.orgId}`, TETO_POR_ORG, JANELA_SEGUNDOS);
  if (!teto.allowed) {
    return fail("rate_limited", t("Muitas tentativas. Aguarde alguns minutos antes de tentar novamente."), 429, {
      requestId,
      headers: { "Retry-After": String(JANELA_SEGUNDOS) },
    });
  }

  let input;
  try {
    input = await validateRequest(definirSenhaSchema, req);
  } catch (err) {
    if (err instanceof ApiError) {
      return fail(err.code, err.message, err.status, {
        details: err.details as Record<string, unknown> | undefined,
        requestId,
      });
    }
    throw err;
  }

  const { data: target, error: targetErr } = await admin
    .from("user_organizations")
    .select("id, revoked_at")
    .eq("organization_id", activeOrg.orgId)
    .eq("user_id", targetUserId)
    .maybeSingle();
  if (targetErr) return fail("internal_error", targetErr.message, 500, { requestId });
  if (!target || target.revoked_at) {
    return fail("not_found", t("Membro não encontrado."), 404, { requestId });
  }

  // O dono da instalação não tem a senha trocada por um admin de empresa.
  const { data: dono, error: donoErr } = await admin
    .from("platform_admins")
    .select("user_id")
    .eq("user_id", targetUserId)
    .is("revoked_at", null)
    .maybeSingle();
  if (donoErr) return fail("internal_error", donoErr.message, 500, { requestId });
  if (dono) return recusa();

  const marcar = (valor: boolean) =>
    admin
      .from("user_organizations")
      .update({ senha_provisoria: valor })
      .eq("organization_id", activeOrg.orgId)
      .eq("user_id", targetUserId);

  // Com troca obrigatória, a marca vem ANTES: se a senha falhar, sobra uma troca
  // a mais; o contrário deixaria a senha definida valendo sem a obrigação.
  if (input.exigir_troca) {
    const { error } = await marcar(true);
    if (error) return fail("internal_error", error.message, 500, { requestId });
  }

  const { data: atualizado, error: senhaErr } = await admin.auth.admin.updateUserById(targetUserId, {
    password: input.password,
    email_confirm: true,
    app_metadata: { [CHAVE_DA_SENHA_VISIVEL]: cifrarSenha(input.password) },
  });
  invalidarUsuario(targetUserId);
  if (senhaErr || !atualizado?.user) {
    // Só status/código: a mensagem do GoTrue pode citar o corpo.
    logger.warn("team.password: updateUserById recusou", {
      organization_id: activeOrg.orgId,
      request_id: requestId,
      status: senhaErr?.status,
      code: senhaErr?.code,
    });
    return fail("internal_error", t("Não foi possível salvar a senha. Tente outra."), 500, { requestId });
  }

  // Sem troca obrigatória, a marca antiga só cai DEPOIS de a senha nova valer.
  if (!input.exigir_troca) {
    const { error } = await marcar(false);
    if (error) return fail("internal_error", error.message, 500, { requestId });
  }

  // Quem errou a senha várias vezes está bloqueado; a senha nova não entraria.
  if (atualizado.user.email) await liberarBloqueioProgressivo(atualizado.user.email);

  await audit({
    action: "member.password_set",
    actorUserId: authUser.id,
    organizationId: activeOrg.orgId,
    resourceType: "membership",
    resourceId: target.id,
    requestId,
    metadata: { target_user_id: targetUserId, exigir_troca: input.exigir_troca },
  });

  return ok({ user_id: targetUserId, deve_trocar_senha: input.exigir_troca }, { requestId });
}

/** A senha definida por quem administra, só para o dono da instalação. */
export async function GET(
  _req: NextRequest,
  ctx: { params: Promise<{ user_id: string }> },
): Promise<Response> {
  const requestId = randomUUID();
  const { user_id: targetUserId } = await ctx.params;

  const authz = await requireRole("admin", { requestId, resource: "team" });
  if (!authz.ok) return authz.response;
  const { user: authUser, org: activeOrg } = authz;
  const t = (texto: string) => traduzir(texto, authUser.idioma);

  if (!escreveComoPlatformAdmin(authUser) || authUser.support) {
    return fail("forbidden", t("Só o dono da instalação pode ver senhas."), 403, { requestId });
  }
  if (!isServiceRoleConfigured()) {
    return fail("internal_error", t("Serviço indisponível no momento."), 503, { requestId });
  }
  const admin = createAdminClient();

  const { data: target, error: targetErr } = await admin
    .from("user_organizations")
    .select("id, revoked_at")
    .eq("organization_id", activeOrg.orgId)
    .eq("user_id", targetUserId)
    .maybeSingle();
  if (targetErr) return fail("internal_error", targetErr.message, 500, { requestId });
  if (!target || target.revoked_at) {
    return fail("not_found", t("Membro não encontrado."), 404, { requestId });
  }

  const { data, error } = await admin.auth.admin.getUserById(targetUserId);
  if (error || !data?.user) {
    return fail("internal_error", t("Serviço indisponível no momento."), 503, { requestId });
  }
  const password = abrirSenha(data.user.app_metadata?.[CHAVE_DA_SENHA_VISIVEL]);

  await audit({
    action: "member.password_viewed",
    actorUserId: authUser.id,
    organizationId: activeOrg.orgId,
    resourceType: "membership",
    resourceId: target.id,
    requestId,
    metadata: { target_user_id: targetUserId, havia: password !== null },
  });

  return ok({ password }, { requestId, headers: { "Cache-Control": "no-store" } });
}
