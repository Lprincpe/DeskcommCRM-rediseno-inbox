import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { chaveDoQuadro } from "@/hooks/kanban/useBoard";
import { apiClient } from "@/lib/api/client";
import type { CustomFieldDef } from "@/lib/schemas/settings";

import { BotaoRegistrarVenda } from "./BotaoRegistrarVenda";
import { RegistrarVendaDialog } from "./RegistrarVendaDialog";

vi.mock("@/hooks/auth/AuthProvider", () => ({ useActiveOrg: () => ({ orgId: "o", currency: "PEN" }), useMoedaDaOrgAtiva: () => "PEN" }));

const LEAD = "22222222-2222-4222-8222-222222222222";

// Dois negócios diferentes: o código não depende do nome do campo.
const CASOS: CustomFieldDef[] = [
  { key: "nome_do_aluno", label: "Nome do aluno", type: "text", obrigatorio_em: { ao_ganhar: true } },
  { key: "placa", label: "Placa do carro", type: "text", obrigatorio_em: { ao_ganhar: true } },
];

function montar(campos: CustomFieldDef[], valores: Record<string, unknown>, gravarDados = vi.fn(async () => {})) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RegistrarVendaDialog open onOpenChange={() => {}} leadId={LEAD} campos={campos} valores={valores} gravarDados={gravarDados} />
    </QueryClientProvider>,
  );
  fireEvent.change(screen.getByLabelText("Valor"), { target: { value: "180" } });
}

describe("registrar venda pede os dados obrigatórios que faltam", () => {
  afterEach(() => vi.restoreAllMocks());

  it.each(CASOS)("$label: bloqueia até preencher e grava antes da venda", async (campo) => {
    const gravar = vi.fn(async () => {});
    const post = vi.spyOn(apiClient, "post").mockResolvedValue({ data: {} } as never);
    montar([campo], {}, gravar);

    expect(screen.getByTestId("salvar-venda")).toBeDisabled();
    fireEvent.change(screen.getByLabelText(new RegExp(campo.label)), { target: { value: "X1" } });
    fireEvent.click(screen.getByTestId("salvar-venda"));

    await waitFor(() => expect(post).toHaveBeenCalled());
    expect(gravar).toHaveBeenCalledWith({ [campo.key]: "X1" });
  });

  it("dado já preenchido ou não marcado não é pedido", () => {
    montar([CASOS[0]!, { key: "obs", label: "Obs", type: "text" }], { nome_do_aluno: "Ana" });
    expect(screen.queryByTestId("dados-da-venda")).toBeNull();
    expect(screen.getByTestId("salvar-venda")).toBeEnabled();
  });
});

describe("o + do card do funil também pede os dados", () => {
  it.each(CASOS)("$label: lê os campos do quadro carregado", (campo) => {
    const qc = new QueryClient();
    qc.setQueryData(chaveDoQuadro("funil"), { pipeline: { settings: { fields: [campo] } } });
    render(
      <QueryClientProvider client={qc}>
        <BotaoRegistrarVenda leadId={LEAD} pipelineId="funil" valores={{}} />
      </QueryClientProvider>,
    );
    fireEvent.click(screen.getByTestId("card-registrar-venda"));
    expect(screen.getByLabelText(new RegExp(campo.label))).toBeTruthy();
    cleanup();
  });
});
