import { describe, expect, it } from "vitest";
import { estadoDoVencimento, semaforoDoNegocio } from "./semaforo-de-vencimento";

const hoje = "2026-12-31";

describe("semáforo de vencimento", () => {
  it("verde antes do mês, amarelo do dia 1 até o vencimento, vermelho depois", () => {
    expect(estadoDoVencimento("2027-01-15", "2026-12-31")).toBe("ativo");
    expect(estadoDoVencimento("2027-01-15", "2027-01-01")).toBe("vence_no_mes");
    expect(estadoDoVencimento("2027-01-15", "2027-01-15")).toBe("vence_no_mes");
    expect(estadoDoVencimento("2027-01-15", "2027-01-16")).toBe("vencido");
    expect(estadoDoVencimento("", hoje)).toBeNull();
  });

  it("só olha campo marcado e fica com a data que vence primeiro", () => {
    const campos = [
      { key: "a", semaforo_de_vencimento: true },
      { key: "b", semaforo_de_vencimento: true },
      { key: "c" },
    ];
    expect(semaforoDoNegocio(campos, { a: "2027-05-01", b: "2027-02-01", c: "2020-01-01" }, hoje)).toEqual({
      estado: "ativo",
      data: "2027-02-01",
    });
    expect(semaforoDoNegocio(campos, { c: "2020-01-01" }, hoje)).toBeNull();
  });
});
