/**
 * A senha que QUEM ADMINISTRA definiu, guardada cifrada para o dono da
 * instalação consultar. Nunca a senha que a própria pessoa inventa: quando ela
 * troca, o registro é apagado.
 *
 * Mora em `app_metadata` (só o service-role escreve) e não pede mudança de
 * banco. A chave é derivada da service role key, que toda instalação tem:
 * rotacioná-la torna as senhas guardadas ilegíveis, e basta definir de novo.
 */
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

import { invalidarUsuario } from "@/lib/auth/cache-curto";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import { createAdminClient } from "@/lib/supabase/admin";

export const CHAVE_DA_SENHA_VISIVEL = "senha_visivel";

function chave(): Buffer {
  return Buffer.from(hkdfSync("sha256", env.SUPABASE_SERVICE_ROLE_KEY, "", "senha-visivel-v1", 32));
}

export function cifrarSenha(senha: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", chave(), iv);
  const texto = Buffer.concat([c.update(senha, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), texto]).toString("base64");
}

/** `null` quando não há registro ou ele não abre com a chave atual. */
export function abrirSenha(guardada: unknown): string | null {
  if (typeof guardada !== "string" || !guardada) return null;
  try {
    const bruto = Buffer.from(guardada, "base64");
    const d = createDecipheriv("aes-256-gcm", chave(), bruto.subarray(0, 12));
    d.setAuthTag(bruto.subarray(12, 28));
    return Buffer.concat([d.update(bruto.subarray(28)), d.final()]).toString("utf8");
  } catch {
    return null;
  }
}

/** A pessoa trocou a senha: o registro deixou de valer. Falha não desfaz a troca. */
export async function esquecerSenhaVisivel(userId: string): Promise<void> {
  try {
    const { error } = await createAdminClient().auth.admin.updateUserById(userId, {
      app_metadata: { [CHAVE_DA_SENHA_VISIVEL]: null },
    });
    invalidarUsuario(userId);
    if (error) logger.warn("senha visível não pôde ser apagada", { user_id: userId, code: error.code });
  } catch {
    logger.warn("senha visível não pôde ser apagada", { user_id: userId });
  }
}
