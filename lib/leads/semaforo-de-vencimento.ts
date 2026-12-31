/**
 * Semáforo de renovação: um campo de data do funil marcado com
 * `semaforo_de_vencimento` pinta o negócio na conversa. Verde antes do mês do
 * vencimento, amarelo do dia 1 desse mês até o dia do vencimento, vermelho depois.
 */
export type EstadoDoVencimento = "ativo" | "vence_no_mes" | "vencido";

interface CampoComSemaforo {
  key: string;
  semaforo_de_vencimento?: boolean;
}

/** `data` e `hoje` em `AAAA-MM-DD`. Data ilegível devolve `null`. */
export function estadoDoVencimento(data: unknown, hoje: string): EstadoDoVencimento | null {
  const dia = /^\d{4}-\d{2}-\d{2}/.exec(String(data ?? ""))?.[0];
  if (!dia) return null;
  if (dia < hoje) return "vencido";
  return dia.slice(0, 7) === hoje.slice(0, 7) ? "vence_no_mes" : "ativo";
}

/** Com mais de um campo marcado vale a data que vence primeiro. */
export function semaforoDoNegocio(
  campos: readonly CampoComSemaforo[] | undefined,
  valores: Record<string, unknown> | null | undefined,
  hoje: string,
): { estado: EstadoDoVencimento; data: string } | null {
  const datas = (campos ?? [])
    .filter((c) => c.semaforo_de_vencimento)
    .map((c) => String(valores?.[c.key] ?? "").slice(0, 10))
    .filter((d) => estadoDoVencimento(d, hoje) !== null)
    .sort();
  const data = datas[0];
  return data ? { estado: estadoDoVencimento(data, hoje)!, data } : null;
}
