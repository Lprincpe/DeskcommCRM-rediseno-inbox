import { describe, expect, it } from "vitest";
import { semRespostaDaEquipe } from "./manter-nao-lida";

const base = { status: "open", is_group: false, last_inbound_at: "2027-01-01T10:00:00Z", last_outbound_at: null };

describe("manter não lida", () => {
  it("segura enquanto o cliente falou por último", () => {
    expect(semRespostaDaEquipe(base)).toBe(true);
    expect(semRespostaDaEquipe({ ...base, last_outbound_at: "2027-01-01T09:00:00Z" })).toBe(true);
  });

  it("solta depois da resposta, em grupo e em conversa encerrada", () => {
    expect(semRespostaDaEquipe({ ...base, last_outbound_at: "2027-01-01T11:00:00Z" })).toBe(false);
    expect(semRespostaDaEquipe({ ...base, is_group: true })).toBe(false);
    expect(semRespostaDaEquipe({ ...base, status: "closed" })).toBe(false);
    expect(semRespostaDaEquipe(null)).toBe(false);
  });
});
