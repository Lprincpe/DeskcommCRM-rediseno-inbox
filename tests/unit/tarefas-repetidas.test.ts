import { describe, expect, it } from "vitest";
import { juntarRepetidas } from "@/lib/tarefas/repetidas";
import type { Tarefa } from "@/lib/tarefas/tipos";

const tarefa = (id: string, title: string) => ({ id, title }) as Tarefa;

describe("tarefas repetidas", () => {
  it("junta o mesmo título ignorando a pessoa, maiúsculas e espaços", () => {
    const blocos = juntarRepetidas([
      tarefa("1", "Ana: Recordar precio"),
      tarefa("2", "Confirmar pago"),
      tarefa("3", "Luis: recordar  precio "),
    ]);
    expect(blocos.map((b) => [b.titulo, b.tarefas.map((t) => t.id)])).toEqual([
      ["Recordar precio", ["1", "3"]],
      ["Confirmar pago", ["2"]],
    ]);
  });
});
