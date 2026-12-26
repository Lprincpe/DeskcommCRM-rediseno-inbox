import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FichaRapida } from "@/components/inbox/FichaRapida";
import { escreverHorario, lerHorario } from "@/lib/leads/horario";

const chamadas = vi.hoisted(() => ({ get: vi.fn(), contato: vi.fn(), negocio: vi.fn() }));

vi.mock("@/hooks/i18n/useT", () => ({ useT: () => (s: string) => s }));
vi.mock("@/hooks/auth/AuthProvider", () => ({ useActiveOrg: () => ({ country: "PE", currency: "PEN" }) }));
vi.mock("@/lib/api/client", () => ({ apiClient: { get: chamadas.get } }));
vi.mock("@/hooks/contacts/useUpdateContact", () => ({
  useUpdateContact: () => ({ mutateAsync: chamadas.contato }),
}));
vi.mock("@/hooks/kanban/useUpdateLead", () => ({
  useEditLead: () => ({ mutateAsync: chamadas.negocio }),
}));

describe("horário", () => {
  it("escreve na ordem da semana e lê em espanhol", () => {
    expect(escreverHorario(["Qui", "Ter"], "17:00", (s) => s)).toBe("Ter, Qui · 17:00");
    expect(lerHorario("Lun, Mié · 17:00")).toEqual({ dias: ["Seg", "Qua"], hora: "17:00" });
    expect(lerHorario(undefined)).toEqual({ dias: [], hora: "" });
  });
});

describe("ficha rápida", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    chamadas.get.mockReset().mockResolvedValue({ data: { custom_fields: { outro: "fica" } } });
    chamadas.contato.mockReset().mockResolvedValue({});
    chamadas.negocio.mockReset().mockResolvedValue({});
  });
  afterEach(() => vi.useRealTimers());

  it("salva sozinha só o que mudou, sem apagar o resto do contato", async () => {
    render(
      <FichaRapida
        contactId="c1"
        nome="Ana"
        camposDoContato={[{ key: "idade", label: "Idade do menor", type: "number", ficha_rapida: true }]}
        valoresDoContato={{}}
        negocio={{ id: "n1", pipeline_id: "p1", custom_fields: {} }}
        camposDoNegocio={[{ key: "mes", label: "Mês", type: "text", ficha_rapida: true }]}
        valor={null}
        podeEditar
        onSalvo={() => {}}
      />,
    );
    fireEvent.change(screen.getByLabelText("Idade do menor"), { target: { value: "8" } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1300);
    });
    expect(chamadas.contato).toHaveBeenCalledWith({ custom_fields: { outro: "fica", idade: 8 } });
    expect(chamadas.negocio).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Mês"), { target: { value: "2" } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1300);
    });
    expect(chamadas.negocio).toHaveBeenCalledWith({ leadId: "n1", patch: { custom_fields: { mes: "2" } } });
  });
});
