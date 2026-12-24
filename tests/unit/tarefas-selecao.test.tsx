import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { ListaDeTarefas } from "@/app/app/tasks/_components/ListaDeTarefas";
import type { Tarefa } from "@/lib/tarefas/tipos";

vi.mock("@/hooks/i18n/useT", () => ({ useT: () => (texto: string) => texto }));
vi.mock("@/hooks/i18n/useLocaleDeData", () => ({ useTagDeIdioma: () => "pt-BR" }));
vi.mock("@/hooks/auth/AuthProvider", () => ({ useUser: () => ({ id: "u-eu" }) }));
vi.mock("@/hooks/inbox/useAssignableMembers", () => ({ useAssignableMembers: () => ({ data: [] }) }));

const tarefa = (id: string, title: string) =>
  ({ id, title, status: "pending", priority: "medium", due_date: null }) as unknown as Tarefa;

function tela(aoApagarVarias = vi.fn(async () => undefined), aoReprogramar = vi.fn(async () => undefined)) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ListaDeTarefas
        comAbas
        podeEditar
        tarefas={[tarefa("1", "Ana: cobrar"), tarefa("2", "Luis: cobrar"), tarefa("3", "Ligar")]}
        aoAlternarConcluida={vi.fn(async () => undefined)}
        aoEditar={vi.fn()}
        aoApagar={vi.fn(async () => undefined)}
        aoApagarVarias={aoApagarVarias}
        aoReprogramar={aoReprogramar}
      />
    </QueryClientProvider>,
  );
  return { aoApagarVarias, aoReprogramar };
}

describe("tarefas em massa", () => {
  it("apaga só as marcadas, e só depois de confirmar", async () => {
    const user = userEvent.setup();
    const { aoApagarVarias } = tela();
    await user.click(screen.getByRole("button", { name: "Selecionar" }));
    await user.click(screen.getByRole("checkbox", { name: "Selecionar a tarefa: Ligar" }));
    await user.click(screen.getByRole("button", { name: "Apagar (1)" }));
    expect(aoApagarVarias).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Confirmar apagar (1)" }));
    expect(aoApagarVarias).toHaveBeenCalledWith(["3"]);
  });

  it("marcar o grupo marca as tarefas dele", async () => {
    const user = userEvent.setup();
    const { aoApagarVarias } = tela();
    await user.click(screen.getByRole("button", { name: "Selecionar" }));
    await user.click(screen.getByRole("checkbox", { name: "Selecionar o grupo: cobrar" }));
    await user.click(screen.getByRole("button", { name: "Apagar (2)" }));
    await user.click(screen.getByRole("button", { name: "Confirmar apagar (2)" }));
    expect(aoApagarVarias).toHaveBeenCalledWith(["1", "2"]);
  });

  it("reprograma uma tarefa só", async () => {
    const user = userEvent.setup();
    const { aoReprogramar } = tela();
    const botoes = screen.getAllByRole("button", { name: "Reprogramar a tarefa" });
    await user.click(botoes[botoes.length - 1]!);
    await user.type(screen.getByLabelText("Novo prazo"), "2026-12-28");
    await user.click(screen.getByRole("button", { name: "Confirmar (1)" }));
    expect(aoReprogramar).toHaveBeenCalledWith([{ id: "3", due_date: new Date(2026, 11, 28, 9).toISOString() }]);
  });
});
