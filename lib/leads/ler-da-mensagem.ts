/**
 * "Preencher a partir da mensagem": lê linhas "Rótulo: valor" que o cliente
 * escreveu e casa com o rótulo dos campos da ficha. Sem IA: rótulo que não
 * bate ou valor que não serve para o tipo do campo é ignorado.
 */
export interface CampoLegivel {
  key: string;
  label: string;
  type: string;
  options?: ReadonlyArray<{ value: string; label: string; aliases?: string[] }>;
  /** Outros rótulos aceitos além do `label`. */
  aliases?: string[];
}

const normalizar = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

function lerData(v: string): string | null {
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(v);
  const local = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})$/.exec(v);
  if (!iso && !local) return null;
  const ano = iso ? Number(iso[1]) : Number(local![3]!.length === 2 ? `20${local![3]}` : local![3]);
  const mes = Number(iso ? iso[2] : local![2]);
  const dia = Number(iso ? iso[3] : local![1]);
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  if (d.getUTCMonth() !== mes - 1 || d.getUTCDate() !== dia) return null;
  return d.toISOString().slice(0, 10);
}

function converter(campo: CampoLegivel, v: string): string | number | null {
  switch (campo.type) {
    case "text":
    case "textarea":
    case "phone":
    case "url":
      return v.slice(0, 500);
    case "email":
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? v : null;
    case "number":
      return /^-?\d+([.,]\d+)?$/.test(v) ? Number(v.replace(",", ".")) : null;
    case "date":
      return lerData(v);
    case "select":
    case "searchable_select": {
      const alvo = normalizar(v);
      const opcao = campo.options?.find((o) =>
        [o.label, o.value, ...(o.aliases ?? [])].some((n) => normalizar(n) === alvo),
      );
      return opcao?.value ?? null;
    }
    default:
      return null;
  }
}

/** `textos` do mais antigo ao mais novo: o que foi escrito por último vence. */
export function lerDaMensagem(
  textos: readonly string[],
  campos: readonly CampoLegivel[],
): Record<string, string | number> {
  const porRotulo = new Map<string, CampoLegivel>();
  for (const campo of campos) {
    for (const nome of [campo.label, ...(campo.aliases ?? [])]) porRotulo.set(normalizar(nome), campo);
  }
  const achados: Record<string, string | number> = {};
  for (const linha of textos.join("\n").split("\n")) {
    const par = /^([^:=]{2,80})[:=](.+)$/.exec(linha);
    if (!par) continue;
    const campo = porRotulo.get(normalizar(par[1]!));
    if (!campo) continue;
    const texto = par[2]!.replace(/^[\s*_]+|[\s*_]+$/g, "");
    const valor = texto ? converter(campo, texto) : null;
    if (valor !== null) achados[campo.key] = valor;
  }
  return achados;
}
