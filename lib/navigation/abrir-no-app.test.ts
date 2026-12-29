/**
 * @vitest-environment jsdom
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import { abrirNoApp, registrarNavegador } from "./abrir-no-app";

describe("abrir a partir de um aviso", () => {
  afterEach(() => vi.unstubAllGlobals());

  function comJanela() {
    const assign = vi.fn();
    vi.stubGlobal("window", { location: { assign, origin: "https://app.teste" } });
    return assign;
  }

  it("dentro do app usa o roteador, sem recarregar", () => {
    const assign = comJanela();
    const navegar = vi.fn();
    const soltar = registrarNavegador(navegar);
    abrirNoApp("/app/inbox?id=c1");
    abrirNoApp("https://app.teste/app/inbox?id=c2");
    soltar();
    expect(navegar.mock.calls).toEqual([["/app/inbox?id=c1"], ["/app/inbox?id=c2"]]);
    expect(assign).not.toHaveBeenCalled();
  });

  it("sem roteador, ou fora do app, carrega a página", () => {
    const assign = comJanela();
    abrirNoApp("/app/inbox?id=c1");
    const soltar = registrarNavegador(vi.fn());
    abrirNoApp("https://outro.teste/app/inbox");
    soltar();
    expect(assign.mock.calls).toEqual([["/app/inbox?id=c1"], ["https://outro.teste/app/inbox"]]);
  });
});
