/**
 * @vitest-environment jsdom
 */
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { ResultadoDaInscricao } from "@/lib/notifications/push_client";

const estado = vi.hoisted(() => ({
  permissao: "granted" as string,
  pedir: vi.fn(async () => "granted"),
  inscrever: vi.fn(
    async (_opcoes?: { refazer?: boolean }): Promise<ResultadoDaInscricao> => ({
      situacao: "ativo",
      motivo: "",
    }),
  ),
}));

vi.mock("@/hooks/i18n/useT", () => ({ useT: () => (chave: string) => chave }));
vi.mock("@/hooks/notifications/useNotificationPermission", () => ({
  useNotificationPermission: () => ({ permission: estado.permissao, request: estado.pedir }),
}));
vi.mock("@/lib/notifications/push_client", () => ({
  syncPushSubscription: (o?: { refazer?: boolean }) => estado.inscrever(o),
}));

import { EsteAparelho } from "./_este-aparelho";

describe("cartão Este aparelho", () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    estado.permissao = "granted";
  });

  it("inscrito: diz que recebe", async () => {
    render(<EsteAparelho />);
    await screen.findByText("Este aparelho está inscrito e recebe avisos.");
  });

  it("permissão dada mas sem inscrição: avisa e o botão refaz", async () => {
    estado.inscrever.mockResolvedValueOnce({ situacao: "ignorado", motivo: "navegador_recusou" });
    render(<EsteAparelho />);
    await screen.findByText("Este aparelho NÃO está inscrito: os avisos não chegam com o site fechado.");
    fireEvent.click(screen.getByRole("button", { name: "Ativar avisos neste aparelho" }));
    await screen.findByText("Este aparelho está inscrito e recebe avisos.");
    expect(estado.inscrever).toHaveBeenLastCalledWith({ refazer: true });
  });

  it("sem permissão ainda: o toque pede a permissão antes", async () => {
    estado.permissao = "default";
    render(<EsteAparelho />);
    expect(estado.inscrever).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Ativar avisos neste aparelho" }));
    await waitFor(() => expect(estado.inscrever).toHaveBeenCalledWith({ refazer: false }));
    expect(estado.pedir).toHaveBeenCalledTimes(1);
  });

  it("bloqueado ou sem suporte: sem botão que não funciona", () => {
    estado.permissao = "denied";
    render(<EsteAparelho />);
    expect(screen.queryByRole("button")).toBeNull();
    cleanup();
    estado.permissao = "unsupported";
    render(<EsteAparelho />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByRole("link").getAttribute("href")).toBe("/app/settings/aplicativo");
  });
});
