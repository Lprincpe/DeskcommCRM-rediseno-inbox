import { describe, expect, it } from "vitest";

import { aplicarEventoNoFio } from "./mensagem-do-realtime";

const meu = {
  id: "temp-1",
  direction: "outbound",
  sent_via: "user",
  type: "text",
  body: "Entiendo",
  created_at: "2026-12-28T12:55:00Z",
  metadata: { _optimistic: true },
};

function inserir(linha: Record<string, unknown>) {
  const dados = { pages: [{ data: [meu] }], pageParams: [undefined] };
  const depois = aplicarEventoNoFio(dados, {
    tipo: "insercao",
    linha: { id: "eco", direction: "outbound", type: "text", created_at: "2026-12-28T12:55:01Z", ...linha },
  });
  return depois!.pages[0]!.data.map((m) => m.id);
}

describe("o eco do canal não aparece como segunda mensagem", () => {
  it("cópia do meu envio em voo é ignorada", () => {
    expect(inserir({ sent_via: "external_device", body: "Entiendo" })).toEqual(["temp-1"]);
  });

  it("com assinatura no começo, também", () => {
    expect(inserir({ sent_via: "external_device", body: "*Luis:*\nEntiendo" })).toEqual(["temp-1"]);
  });

  it("outro texto digitado no celular entra normalmente", () => {
    expect(inserir({ sent_via: "external_device", body: "Ya te llamo" })).toEqual(["temp-1", "eco"]);
  });

  it("mensagem do cliente com o mesmo texto entra", () => {
    expect(inserir({ direction: "inbound", body: "Entiendo" })).toEqual(["temp-1", "eco"]);
  });
});
