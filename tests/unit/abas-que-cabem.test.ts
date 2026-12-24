import { describe, expect, it } from "vitest";
import { abasSemEspaco } from "@/lib/inbox/abas-que-cabem";

const larguras = { fila: 60, todas: 70, arquivadas: 70 };
const abas = ["fila", "todas", "arquivadas"] as const;

describe("abasSemEspaco", () => {
  it("manda para o menu o que não cabe, sem mudar a ordem", () => {
    expect(abasSemEspaco(abas, larguras, 150, "fila")).toEqual(["arquivadas"]);
  });
  it("a aba aberta fica à vista", () => {
    expect(abasSemEspaco(abas, larguras, 150, "arquivadas")).toEqual(["todas"]);
  });
  it("sem medida, nada sai", () => {
    expect(abasSemEspaco(abas, {}, 150, "fila")).toEqual([]);
    expect(abasSemEspaco(abas, larguras, 0, "fila")).toEqual([]);
  });
});
