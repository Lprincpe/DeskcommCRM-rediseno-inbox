import { beforeEach, describe, expect, it, vi } from "vitest";

import { comCacheCurto, esquecerTudo, invalidarUsuario } from "@/lib/auth/cache-curto";

function adiada() {
  let soltar!: (v: string) => void;
  const promessa = new Promise<string>((r) => (soltar = r));
  return { promessa, soltar };
}

describe("cache curto: cargas simultâneas", () => {
  beforeEach(() => esquecerTudo());

  it("chamadas juntas fazem uma carga só", async () => {
    const d = adiada();
    const carregar = vi.fn(() => d.promessa);
    const a = comCacheCurto({ chave: "k", carregar });
    const b = comCacheCurto({ chave: "k", carregar });
    d.soltar("v");
    expect(await Promise.all([a, b])).toEqual(["v", "v"]);
    expect(carregar).toHaveBeenCalledTimes(1);
  });

  it("depois de uma invalidação ninguém entra na carga antiga", async () => {
    const velha = adiada();
    const a = comCacheCurto({ chave: "k", carregar: () => velha.promessa });
    invalidarUsuario("u1");
    const b = comCacheCurto({ chave: "k", carregar: async () => "novo" });
    velha.soltar("velho");
    expect(await Promise.all([a, b])).toEqual(["velho", "novo"]);
  });

  it("erro não fica guardado", async () => {
    await expect(
      comCacheCurto({ chave: "k", carregar: () => Promise.reject(new Error("fora")) }),
    ).rejects.toThrow("fora");
    expect(await comCacheCurto({ chave: "k", carregar: async () => "ok" })).toBe("ok");
  });
});
