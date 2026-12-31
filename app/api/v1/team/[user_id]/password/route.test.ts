import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({
  alcance: true,
  alvo: { id: "v1", revoked_at: null } as { id: string; revoked_at: string | null } | null,
  dono: null as { user_id: string } | null,
  ordem: [] as string[],
  audit: vi.fn(),
}));

vi.mock("@/lib/impersonate/support", () => ({ requireSupportWrite: async () => null }));
vi.mock("@/lib/auth/require-role", () => ({
  requireRole: async () => ({
    ok: true,
    user: { id: "eu", idioma: "pt-BR" },
    org: { orgId: "org1", role: "admin" },
  }),
}));
vi.mock("@/lib/auth/criar-pessoa-com-senha", () => ({ podeCriarPessoaComSenha: async () => h.alcance }));
vi.mock("@/lib/ai/dispatcher/rate-limit", () => ({
  checkRateLimit: async () => ({ allowed: true, limit: 20, count: 1 }),
}));
vi.mock("@/lib/audit", () => ({ audit: h.audit, isServiceRoleConfigured: () => true }));
vi.mock("@/lib/auth/cache-curto", () => ({ invalidarUsuario: () => undefined }));
vi.mock("@/lib/auth/rate-limit", () => ({
  liberarBloqueioProgressivo: async () => {
    h.ordem.push("desbloqueio");
  },
}));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: (tabela: string) => {
      const q: Record<string, unknown> = {};
      let escrita = false;
      q.select = () => q;
      q.eq = () => q;
      q.is = () => q;
      q.update = () => {
        escrita = true;
        h.ordem.push("marca");
        return q;
      };
      q.maybeSingle = async () => ({ data: tabela === "platform_admins" ? h.dono : h.alvo, error: null });
      q.then = (ok: (v: unknown) => void) => ok({ error: null, data: escrita ? null : [] });
      return q;
    },
    auth: {
      admin: {
        updateUserById: async () => {
          h.ordem.push("senha");
          return { data: { user: { email: "a@b.co" } }, error: null };
        },
      },
    },
  }),
}));

import { POST } from "./route";

const SENHA = "frase-comprida-2027";
const chamar = (userId = "outro", body: unknown = { password: SENHA }) =>
  POST(
    new Request("http://localhost/x", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }) as never,
    { params: Promise.resolve({ user_id: userId }) },
  );

describe("POST /api/v1/team/[user_id]/password", () => {
  beforeEach(() => {
    h.alcance = true;
    h.alvo = { id: "v1", revoked_at: null };
    h.dono = null;
    h.ordem = [];
    h.audit.mockClear();
  });

  it("marca a troca obrigatória antes de gravar a senha, e não a registra", async () => {
    const res = await chamar();
    expect(res.status).toBe(200);
    expect(h.ordem).toEqual(["marca", "senha", "desbloqueio"]);
    expect(JSON.stringify(h.audit.mock.calls)).not.toContain(SENHA);
    expect(await res.text()).not.toContain(SENHA);
  });

  it.each([
    ["a própria conta", () => undefined, "eu", 409],
    ["instalação com várias empresas", () => (h.alcance = false), "outro", 409],
    ["o dono da instalação", () => (h.dono = { user_id: "outro" }), "outro", 409],
    ["quem não é membro", () => (h.alvo = null), "outro", 404],
    ["membro revogado", () => (h.alvo = { id: "v1", revoked_at: "2026-01-01" }), "outro", 404],
  ])("recusa %s sem escrever nada", async (_nome, preparar, userId, status) => {
    preparar();
    expect((await chamar(userId)).status).toBe(status);
    expect(h.ordem).toEqual([]);
  });

  it("sem exigir troca, só mexe na marca depois de a senha valer", async () => {
    expect((await chamar("outro", { password: SENHA, exigir_troca: false })).status).toBe(200);
    expect(h.ordem).toEqual(["senha", "marca", "desbloqueio"]);
  });

  it("recusa senha curta", async () => {
    expect((await chamar("outro", { password: "curta" })).status).toBeGreaterThanOrEqual(400);
    expect(h.ordem).toEqual([]);
  });
});
