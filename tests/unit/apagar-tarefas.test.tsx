import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useTasks } from "@/hooks/tasks/useTasks";

const resposta = (data: unknown, ok = true) => ({ ok, json: async () => (ok ? { data } : { error: {} }) });

afterEach(() => vi.unstubAllGlobals());

describe("apagar várias tarefas", () => {
  it("somem na hora, e a falha de uma não deixa as outras sem apagar", async () => {
    const ids = Array.from({ length: 9 }, (_, i) => `t${i}`);
    const no_servidor = new Set(ids);
    let soltar = () => {};
    const trava = new Promise<void>((r) => (soltar = r));
    vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method !== "DELETE") return resposta({ tasks: [...no_servidor].map((id) => ({ id })) });
      await trava;
      const id = url.split("/").pop()!;
      if (id === "t0") return resposta(null, false);
      no_servidor.delete(id);
      return resposta({ deleted: true });
    }));
    const qc = new QueryClient();
    const { result } = renderHook(() => useTasks(), {
      wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>,
    });
    await waitFor(() => expect(result.current.tarefas).toHaveLength(9));

    let pedido!: Promise<unknown>;
    act(() => {
      pedido = result.current.apagarTarefas(ids).catch((e) => e);
    });
    await waitFor(() => expect(result.current.tarefas).toHaveLength(0));

    await act(async () => {
      soltar();
      expect(await pedido).toBeInstanceOf(Error);
    });
    await waitFor(() => expect(result.current.tarefas.map((t) => t.id)).toEqual(["t0"]));
  });
});
