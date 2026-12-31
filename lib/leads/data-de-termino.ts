/**
 * Data de término calculada: um campo de data do funil declara de quais campos
 * sai (`termina_de`: início + duração em meses). Calcula só quando um dos dois
 * muda, e a data continua editável à mão.
 */
interface CampoComTermino {
  key: string;
  termina_de?: { inicio: string; meses: string };
}

/** "3", 3, "3 meses", "1 ano" → meses. O que não dá para ler devolve `null`. */
export function lerMeses(valor: unknown): number | null {
  const achado = /^\s*(\d{1,3})\s*([^\d\s]*)/.exec(String(valor ?? ""));
  if (!achado) return null;
  const n = Number(achado[1]);
  const unidade = (achado[2] ?? "").toLowerCase();
  const meses = /^(ano|año|year)/.test(unidade) ? n * 12 : n;
  return meses > 0 && meses <= 600 ? meses : null;
}

/** Mesmo dia N meses depois; dia que não existe cai no último do mês. */
export function somarMeses(data: unknown, meses: number): string | null {
  const achado = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(data ?? ""));
  if (!achado) return null;
  const [ano, mes, dia] = [Number(achado[1]), Number(achado[2]), Number(achado[3])];
  const alvo = new Date(Date.UTC(ano, mes - 1 + meses, 1));
  const ultimo = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  alvo.setUTCDate(Math.min(dia, ultimo));
  return alvo.toISOString().slice(0, 10);
}

export function aplicarDatasDeTermino(
  campos: readonly CampoComTermino[],
  antes: Record<string, unknown>,
  depois: Record<string, unknown>,
): Record<string, unknown> {
  let saida = depois;
  for (const campo of campos) {
    const regra = campo.termina_de;
    if (!regra) continue;
    if (antes[regra.inicio] === depois[regra.inicio] && antes[regra.meses] === depois[regra.meses]) continue;
    const meses = lerMeses(depois[regra.meses]);
    const fim = meses === null ? null : somarMeses(depois[regra.inicio], meses);
    if (fim) saida = { ...saida, [campo.key]: fim };
  }
  return saida;
}
