import { describe, expect, it } from "vitest";
import { comPendenteAteResponder, pendenteAteResponderLigado, semRespostaDaEquipe } from "./manter-nao-lida";

const base = { status: "claimed", is_group: false, last_inbound_at: "2027-01-01T10:00:00Z", last_outbound_at: null };

describe("pendente até responder", () => {
  it("segura enquanto o cliente falou por último", () => {
    expect(semRespostaDaEquipe(base)).toBe(true);
    expect(semRespostaDaEquipe({ ...base, last_outbound_at: "2027-01-01T09:00:00Z" })).toBe(true);
  });

  it("solta com resposta, com 'marcar como lida', em grupo e encerrada", () => {
    expect(semRespostaDaEquipe({ ...base, last_outbound_at: "2027-01-01T11:00:00Z" })).toBe(false);
    expect(semRespostaDaEquipe({ ...base, metadata: { lida_em: "2027-01-01T10:05:00Z" } })).toBe(false);
    expect(semRespostaDaEquipe({ ...base, metadata: { lida_em: "2027-01-01T09:05:00Z" } })).toBe(true);
    expect(semRespostaDaEquipe({ ...base, is_group: true })).toBe(false);
    expect(semRespostaDaEquipe({ ...base, status: "closed" })).toBe(false);
  });

  it("ligado por padrão; a empresa desliga sem perder o resto do settings", () => {
    expect(pendenteAteResponderLigado({})).toBe(true);
    const s = comPendenteAteResponder({ inbox: { x: 1 }, crm: 2 }, false);
    expect(s).toEqual({ crm: 2, inbox: { x: 1, pendente_ate_responder: false } });
    expect(pendenteAteResponderLigado(s)).toBe(false);
  });
});
