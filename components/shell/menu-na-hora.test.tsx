/**
 * @vitest-environment jsdom
 */
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

// O servidor que nunca responde: o menu tem de mudar mesmo assim.
const toggle = vi.fn((_recolhido: boolean) => new Promise<void>(() => {}));
vi.mock("@/app/actions/shell/toggleSidebar", () => ({ toggleSidebar: (r: boolean) => toggle(r) }));
vi.mock("next/navigation", () => ({
  usePathname: () => "/app/inbox",
  useRouter: () => ({ push: vi.fn(), prefetch: vi.fn() }),
}));
vi.mock("@/hooks/auth/AuthProvider", () => ({
  useAuth: () => ({ user: { id: "u", is_platform_admin: false }, activeOrg: null }),
}));
vi.mock("@/components/connections/ConnectionHealthDot", () => ({ ConnectionHealthDot: () => null }));
vi.mock("@/components/shell/ContadorDeCasos", () => ({ ContadorDeCasos: () => null }));
vi.mock("@/components/shell/ContadorDaFila", () => ({ ContadorDaFila: () => null }));
vi.mock("@/components/shell/ContadorDeTarefas", () => ({ ContadorDeTarefas: () => null }));
vi.mock("@/components/shell/VersionFooter", () => ({ VersionFooter: () => null }));

import { Sidebar } from "./Sidebar";

describe("menu da esquerda", () => {
  it("abre no clique, sem esperar o servidor", () => {
    render(<Sidebar collapsed />);
    const menu = screen.getByRole("complementary");
    expect(menu.className).toContain("w-16");
    fireEvent.click(screen.getByRole("button", { name: "Expandir sidebar" }));
    expect(menu.className).toContain("w-60");
    expect(toggle).toHaveBeenCalledWith(true);
  });
});
