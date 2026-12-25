import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

import { MiDiaClient } from "@/app/app/mi-dia/_client";

const h = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock("@/lib/api/client", () => ({ apiClient: { get: h.get } }));
vi.mock("@/hooks/auth/AuthProvider", () => ({ useUser: () => ({ id: "u1", full_name: "Luis Prueba" }) }));
vi.mock("@/hooks/i18n/useT", () => ({ useT: () => (texto: string) => texto }));
vi.mock("@/hooks/agenda/useAgendamentos", () => ({ useAgendamentos: () => ({ data: [], isError: false }) }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const ontem = new Date(Date.now() - 2 * 86_400_000).toISOString();

it("mostra quem mais espera e só apaga atrasadas depois de confirmar", async () => {
  h.get.mockImplementation(async (url: string) => {
    if (url.includes("counts")) return { data: { fila: 7 } };
    if (url.includes("comando=")) {
      return { data: [{ id: "c1", last_message_at: ontem, awaiting_since: ontem, contacts: { name: "Carla Ríos" } }] };
    }
    return { data: [] };
  });
  const pedido = vi.fn(async (_url: string, init?: RequestInit) => ({
    ok: true,
    json: async () => ({
      data: {
        tasks: init
          ? []
          : [{ id: "t1", title: "Ligar de volta", due_date: ontem, status: "pending", contact_id: null }],
      },
    }),
  }));
  vi.stubGlobal("fetch", pedido);

  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MiDiaClient comandosFila="aguardando,ninguem" />
    </QueryClientProvider>,
  );

  expect(await screen.findByRole("link", { name: "Responder Carla Ríos" })).toBeTruthy();
  expect(screen.getByText("Ver os demais (6) ›")).toBeTruthy();

  fireEvent.click(await screen.findByRole("button", { name: /Atrasadas/ }));
  fireEvent.click(screen.getByLabelText("Selecionar todas"));
  fireEvent.click(screen.getByRole("button", { name: "Apagar" }));
  expect(pedido.mock.calls.some(([, init]) => init?.method === "DELETE")).toBe(false);
  fireEvent.click(screen.getByTestId("confirmar-acao"));
  await waitFor(() => expect(pedido).toHaveBeenCalledWith("/api/v1/tasks/t1", { method: "DELETE" }));
});
