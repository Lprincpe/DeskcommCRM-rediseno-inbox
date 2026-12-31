/**
 * Campo do funil com `so_gerente_altera`: quem atende preenche; depois de
 * gravado, só gerente para cima muda ou apaga.
 */
interface CampoTravavel {
  key: string;
  label: string;
  so_gerente_altera?: boolean;
}

export const temValor = (v: unknown) => v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && v.length === 0);

/** `alterados` é só o que mudou; devolve os que já tinham valor e são travados. */
export function camposTravadosAlterados(
  settings: unknown,
  alterados: Record<string, unknown>,
  gravados: unknown,
): Array<{ key: string; label: string }> {
  const campos = (settings as { fields?: CampoTravavel[] } | null)?.fields;
  if (!Array.isArray(campos)) return [];
  const antes = (gravados ?? {}) as Record<string, unknown>;
  return campos
    .filter((c) => c?.so_gerente_altera === true && c.key in alterados && temValor(antes[c.key]))
    .map((c) => ({ key: c.key, label: c.label }));
}
