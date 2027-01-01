import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** A ficha não pode depender só do negócio em foco: cliente antigo tem o dado em outro funil. */
describe("ficha rápida de cliente antigo", () => {
  const painel = readFileSync("components/inbox/CRMSidePanel.tsx", "utf8");

  it("usa o negócio que tem os campos, e o bloco do funil só esconde quando é o mesmo", () => {
    expect(painel).toContain("negocio={negocioDaFicha}");
    expect(painel).toContain("temFichaRapida && negocioDaFicha?.id === negocioAtivoId");
  });
});
