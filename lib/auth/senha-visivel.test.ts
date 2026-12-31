import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/env", () => ({ env: { SUPABASE_SERVICE_ROLE_KEY: "chave-de-teste" } }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: () => ({}) }));
vi.mock("@/lib/logger", () => ({ logger: { warn: () => undefined } }));

import { abrirSenha, cifrarSenha } from "./senha-visivel";

describe("senha visível", () => {
  it("abre o que cifrou, sem deixar o texto à mostra", () => {
    const guardada = cifrarSenha("frase-comprida-2027");
    expect(Buffer.from(guardada, "base64").toString("utf8")).not.toContain("frase");
    expect(abrirSenha(guardada)).toBe("frase-comprida-2027");
  });

  it("registro ausente ou adulterado não abre", () => {
    const guardada = Buffer.from(cifrarSenha("frase-comprida-2027"), "base64");
    guardada[guardada.length - 1]! ^= 1;
    expect(abrirSenha(guardada.toString("base64"))).toBeNull();
    expect(abrirSenha(undefined)).toBeNull();
  });
});
