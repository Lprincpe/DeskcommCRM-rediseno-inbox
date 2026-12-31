import { describe, expect, it } from "vitest";

import { aplicarDatasDeTermino, lerMeses, somarMeses } from "./data-de-termino";

const campos = [{ key: "fim", termina_de: { inicio: "ini", meses: "plano" } }];

describe("data de término", () => {
  it("lê a duração escrita de várias formas", () => {
    expect([lerMeses("3"), lerMeses(3), lerMeses("3 meses"), lerMeses("1 año")]).toEqual([3, 3, 3, 12]);
    expect([lerMeses(""), lerMeses("trimestral"), lerMeses("0")]).toEqual([null, null, null]);
  });

  it("soma meses sem estourar o fim do mês", () => {
    expect(somarMeses("2027-01-15", 3)).toBe("2027-04-15");
    expect(somarMeses("2027-01-31", 1)).toBe("2027-02-28");
    expect(somarMeses("2027-11-30", 3)).toBe("2028-02-29");
  });

  it("calcula quando início ou duração mudam e respeita o ajuste manual", () => {
    const base = { ini: "2027-01-01", plano: "1 mes" };
    expect(aplicarDatasDeTermino(campos, { ini: base.ini }, base).fim).toBe("2027-02-01");
    const manual = { ...base, fim: "2027-02-10" };
    expect(aplicarDatasDeTermino(campos, manual, manual).fim).toBe("2027-02-10");
    expect(aplicarDatasDeTermino(campos, base, { ...base, plano: "?" }).fim).toBeUndefined();
  });
});
