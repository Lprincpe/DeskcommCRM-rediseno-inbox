import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

import { anexarContatoDaTarefa } from "@/lib/tarefas/contato-da-tarefa";
import type { Tarefa } from "@/lib/tarefas/tipos";

function banco(linhas: unknown[]) {
  const filtros: string[] = [];
  const db = {
    from: () => ({
      select: () => ({
        eq: (coluna: string, valor: string) => {
          filtros.push(`${coluna}=${valor}`);
          return { in: async () => ({ data: linhas, error: null }) };
        },
      }),
    }),
  } as unknown as SupabaseClient;
  return { db, filtros };
}

const tarefa = (extra: Partial<Tarefa>) => ({ id: "t", contact_id: null, lead: null, ...extra }) as Tarefa;

describe("nome do contato no cartão da tarefa", () => {
  it("usa o contato da tarefa e, sem ele, o do negócio; sempre dentro da organização", async () => {
    const { db, filtros } = banco([{ id: "c1", name: "Yuli" }, { id: "c2", name: "Marco" }]);
    const saida = await anexarContatoDaTarefa(db, "org", [
      tarefa({ contact_id: "c1" }),
      tarefa({ lead: { id: "l", title: "x", contact_id: "c2" } }),
      tarefa({}),
    ]);
    expect(saida.map((t) => t.contato?.nome)).toEqual(["Yuli", "Marco", undefined]);
    expect(filtros).toEqual(["organization_id=org"]);
  });
});
