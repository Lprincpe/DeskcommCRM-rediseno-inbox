/**
 * O HORÁRIO (tipo `horario`): dias da semana + hora, gravados como TEXTO
 * ("Lun, Mié · 17:00") para que quem só lê (card, ficha, exportação, IA) não
 * precise saber do tipo. A leitura aceita os dias em português e em espanhol.
 */
export const DIAS_DO_HORARIO = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"] as const;
export type DiaDoHorario = (typeof DIAS_DO_HORARIO)[number];

const EM_ESPANHOL: Record<string, DiaDoHorario> = { lun: "Seg", mar: "Ter", "mié": "Qua", mie: "Qua", jue: "Qui", vie: "Sex",
  mon: "Seg", tue: "Ter", wed: "Qua", thu: "Qui", fri: "Sex", sat: "Sáb", sun: "Dom" };

export function lerHorario(valor: unknown): { dias: DiaDoHorario[]; hora: string } {
  if (typeof valor !== "string") return { dias: [], hora: "" };
  const hora = /(\d{2}:\d{2})/.exec(valor)?.[1] ?? "";
  const achados = new Set<DiaDoHorario>();
  for (const parte of valor.toLowerCase().split(/[^a-zà-ú]+/)) {
    const dia = EM_ESPANHOL[parte] ?? DIAS_DO_HORARIO.find((d) => d.toLowerCase() === parte);
    if (dia) achados.add(dia);
  }
  return { dias: DIAS_DO_HORARIO.filter((d) => achados.has(d)), hora };
}

/** O nome do dia na língua de quem usa — chaves literais, como o dicionário exige. */
export function nomeDoDia(dia: DiaDoHorario, t: (texto: string) => string): string {
  switch (dia) {
    case "Seg": return t("Seg");
    case "Ter": return t("Ter");
    case "Qua": return t("Qua");
    case "Qui": return t("Qui");
    case "Sex": return t("Sex");
    case "Sáb": return t("Sáb");
    case "Dom": return t("Dom");
  }
}

export function escreverHorario(
  dias: readonly DiaDoHorario[],
  hora: string,
  t: (texto: string) => string,
): string {
  const nomes = DIAS_DO_HORARIO.filter((d) => dias.includes(d)).map((d) => nomeDoDia(d, t)).join(", ");
  return [nomes, hora].filter(Boolean).join(" · ");
}
