/**
 * Campo do funil com `so_gerente_altera`: quem atende preenche; depois de
 * gravado, só gerente para cima muda ou apaga.
 */
interface CampoTravavel {
  key: string;
  label: string;
  so_gerente_altera?: boolean;
  type?: string;
  maximo_sem_gerente?: number;
}

const acimaDoTeto = (c: CampoTravavel, v: unknown) =>
  c.type === "number" && typeof c.maximo_sem_gerente === "number" && Number(v) > c.maximo_sem_gerente;

export const temValor = (v: unknown) => v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && v.length === 0);

/**
 * `alterados` é só o que mudou. Devolve o que precisa de gerente: campo travado
 * que já tinha valor, ou número acima do teto do campo.
 */
export function camposTravadosAlterados(
  settings: unknown,
  alterados: Record<string, unknown>,
  gravados: unknown,
): Array<{ key: string; label: string }> {
  const campos = (settings as { fields?: CampoTravavel[] } | null)?.fields;
  if (!Array.isArray(campos)) return [];
  const antes = (gravados ?? {}) as Record<string, unknown>;
  return campos
    .filter(
      (c) =>
        c?.key in alterados &&
        ((c.so_gerente_altera === true && temValor(antes[c.key])) || acimaDoTeto(c, alterados[c.key])),
    )
    .map((c) => ({ key: c.key, label: c.label }));
}
