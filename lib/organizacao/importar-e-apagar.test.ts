import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/audit", () => ({ audit: vi.fn() }));

import type { AuthDual } from "@/lib/api/auth-dual";

import { recusaDeImportarEApagar } from "./exigir-importar-e-apagar";
import { atendentePodeImportarEApagar, comImportarEApagar } from "./importar-e-apagar";

function quem(papel: string, settings: unknown, erro = false, via = "session") {
  const consulta = {
    select: () => consulta,
    eq: () => consulta,
    maybeSingle: async () => ({ data: { settings }, error: erro ? { message: "x" } : null }),
  };
  return {
    ok: true,
    via,
    papelDaSessao: papel,
    organizationId: "org",
    actor: { type: "user", id: "u" },
    supabase: { from: () => consulta },
  } as unknown as Extract<AuthDual, { ok: true }>;
}
const pedir = (a: Extract<AuthDual, { ok: true }>) =>
  recusaDeImportarEApagar(a, { requestId: "r", resource: "contacts" });
const liberado = comImportarEApagar({}, true);

describe("importar e apagar em massa", () => {
  it("de fábrica recusa o atendente e deixa passar o gerente", async () => {
    expect((await pedir(quem("agent", {})))?.status).toBe(403);
    expect(await pedir(quem("manager", {}))).toBeNull();
    expect(await pedir(quem("admin", {}))).toBeNull();
  });

  it("a empresa pode liberar o atendente", async () => {
    expect(await pedir(quem("agent", liberado))).toBeNull();
  });

  it("falha de leitura fecha, e token segue a régua dele", async () => {
    expect((await pedir(quem("agent", liberado, true)))?.status).toBe(403);
    expect(await pedir(quem("agent", {}, false, "token"))).toBeNull();
  });

  it("gravar preserva o resto dos ajustes", () => {
    const novo = comImportarEApagar({ calls: { block_incoming: true } }, true);
    expect(novo.calls).toEqual({ block_incoming: true });
    expect(atendentePodeImportarEApagar(novo)).toBe(true);
    expect(atendentePodeImportarEApagar(null)).toBe(false);
  });
});
