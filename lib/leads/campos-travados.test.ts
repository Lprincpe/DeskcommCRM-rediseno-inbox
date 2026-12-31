import { describe, expect, it } from "vitest";
import { camposTravadosAlterados } from "./campos-travados";

const settings = { fields: [{ key: "saldo", label: "Fecha saldo", so_gerente_altera: true }, { key: "obs", label: "Obs" }] };

describe("campos travados", () => {
  it("o primeiro preenchimento passa; mudar ou apagar depois é barrado", () => {
    expect(camposTravadosAlterados(settings, { saldo: "2027-01-10" }, {})).toEqual([]);
    expect(camposTravadosAlterados(settings, { saldo: "2027-02-10" }, { saldo: "2027-01-10" })).toEqual([
      { key: "saldo", label: "Fecha saldo" },
    ]);
    expect(camposTravadosAlterados(settings, { saldo: null }, { saldo: "2027-01-10" })).toHaveLength(1);
    expect(camposTravadosAlterados(settings, { obs: "b" }, { obs: "a" })).toEqual([]);
  });
});
