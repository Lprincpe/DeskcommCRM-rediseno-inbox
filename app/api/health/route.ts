/**
 * GET /api/health — probe de VIDA para a plataforma de hospedagem (fork).
 *
 * Responde 200 enquanto o processo do Next responde. De propósito não consulta
 * Supabase, Redis nem o canal: uma lentidão do banco não deve fazer a plataforma
 * reiniciar o app. O diagnóstico das dependências continua em /api/v1/health.
 *
 * Carimba o X-Request-Id como toda resposta montada à mão sob app/api (#4107).
 */
import { comIdDaRequisicao } from "@/lib/api/wrappers";

export const dynamic = "force-dynamic";

export function GET(req: Request) {
  return comIdDaRequisicao(
    Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } }),
    req,
  );
}
