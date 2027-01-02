import { describe, expect, it } from "vitest";
import { semEcoProvisorio } from "./mensagem-do-realtime";

const meu = { id: "a", direction: "outbound", sent_via: "user", external_id: null, status: "sending", type: "text", body: "oi", created_at: "2027-01-02T10:00:00Z" };
const eco = { id: "b", direction: "outbound", sent_via: "external_device", external_id: "true_x", status: "sent", type: "text", body: "*Ana*\\noi", created_at: "2027-01-02T10:00:01Z" };

describe("semEcoProvisorio", () => {
  it("esconde a cópia do canal enquanto o envio está em voo", () => {
    expect(semEcoProvisorio([meu, eco]).map((m) => m.id)).toEqual(["a"]);
  });

  it("não esconde o que foi digitado no celular depois de o envio terminar", () => {
    const pronto = { ...meu, external_id: "true_y", status: "sent" };
    expect(semEcoProvisorio([pronto, eco])).toHaveLength(2);
  });
});
