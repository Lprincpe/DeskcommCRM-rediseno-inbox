import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";

import { aplicarAtualizacaoNaLista } from "./atualizacao-da-lista";

const linha = (id: string, em: string) => ({
  id,
  status: "open",
  last_message_at: em,
  last_message_preview: "antiga",
});

function montar(filtros: Record<string, unknown>) {
  const qc = new QueryClient();
  const chave = ["conversations", filtros] as const;
  qc.setQueryData(chave, {
    pages: [{ data: [linha("a", "2026-12-27T10:00:00Z"), linha("b", "2026-12-27T09:00:00Z")] }],
    pageParams: [undefined],
  });
  const chegou = {
    eventType: "UPDATE",
    table: "conversations",
    new: { id: "b", last_message_at: "2026-12-27T11:00:00Z", last_message_preview: "nova" },
  };
  const resolvido = aplicarAtualizacaoNaLista(qc, chave, filtros, chegou);
  const dado = qc.getQueryData<{ pages: { data: ReturnType<typeof linha>[] }[] }>(chave);
  return { resolvido, data: dado!.pages[0]!.data };
}

describe("mensagem nova aparece na lista antes da recarga", () => {
  it("sobe para o topo com o texto novo e ainda pede a recarga", () => {
    const { resolvido, data } = montar({});
    expect(resolvido).toBe(false);
    expect(data.map((c) => c.id)).toEqual(["b", "a"]);
    expect(data[0]!.last_message_preview).toBe("nova");
  });

  it("na Fila troca o texto sem mexer na posição", () => {
    const { data } = montar({ assigned_to: "unassigned" });
    expect(data.map((c) => c.id)).toEqual(["a", "b"]);
  });
});
