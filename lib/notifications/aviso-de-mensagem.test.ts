import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { dismiss: vi.fn(), custom: vi.fn() }) }));

import { toast } from "sonner";

import { mostrarAvisoDeMensagem } from "./aviso-de-mensagem";
import { gravarTempoDoAviso } from "./tempo-do-aviso";

type Opcoes = {
  id: string;
  duration: number;
  closeButton: boolean;
  description: string;
  onAutoClose: () => void;
};
const ultima = () => vi.mocked(toast).mock.calls.at(-1)![1] as unknown as Opcoes;
const chega = (body: string) => mostrarAvisoDeMensagem({ title: "Maria", body }, "pt-BR");

afterEach(() => {
  ultima()?.onAutoClose();
  window.localStorage.clear();
  vi.clearAllMocks();
});

describe("aviso de mensagem", () => {
  it("fica 2 segundos de fábrica, e o segundo substitui o primeiro contando os dois", () => {
    chega("oi");
    const primeiro = ultima();
    expect(primeiro.duration).toBe(2000);
    expect(primeiro.description).toBe("oi");
    chega("tudo bem?");
    expect(toast.dismiss).toHaveBeenCalledWith(primeiro.id);
    expect(ultima().description).toBe("tudo bem? · 2 mensagens sem ver");
  });

  it("depois que o aviso sai, a conta recomeça", () => {
    chega("a");
    ultima().onAutoClose();
    chega("b");
    expect(ultima().description).toBe("b");
  });

  it("'até fechar' não tem prazo e ganha o X", () => {
    gravarTempoDoAviso("fechar");
    chega("oi");
    expect(ultima().duration).toBe(Infinity);
    expect(ultima().closeButton).toBe(true);
  });
});
