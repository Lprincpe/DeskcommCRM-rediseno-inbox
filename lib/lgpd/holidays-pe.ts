/**
 * Feriados nacionais do Peru (D. Leg. 713, art. 6, e leis que o ampliam).
 * Não inclui feriados regionais nem dias não úteis compensáveis.
 *
 * ⚠️ 2027: Quinta e Sexta-feira Santa são calculadas pela Páscoa, e havia uma
 * proposta (15/12/2026) de mover feriados para segunda-feira ainda não aprovada.
 * Conferir antes de 2027 virar o ano corrente.
 */
const FIXOS = [
  "01-01", "05-01", "06-07", "06-29", "07-23", "07-28", "07-29", "08-06",
  "08-30", "10-08", "11-01", "12-08", "12-09", "12-25",
];

const SEMANA_SANTA = ["2026-04-02", "2026-04-03", "2027-03-25", "2027-03-26"];

export const HOLIDAYS_PE_ISO: readonly string[] = [
  ...["2026", "2027"].flatMap((ano) => FIXOS.map((dia) => `${ano}-${dia}`)),
  ...SEMANA_SANTA,
].sort();
