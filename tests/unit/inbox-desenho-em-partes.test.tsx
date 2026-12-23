/** @vitest-environment jsdom */
import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useLinhasEmPartes } from "@/hooks/useEmPartes";

afterEach(() => vi.unstubAllEnvs());

describe("desenho em partes", () => {
  it("começa pelas primeiras linhas e chega a todas", () => {
    vi.stubEnv("NODE_ENV", "production");
    const vistas: number[] = [];
    const { result } = renderHook(() => {
      const n = useLinhasEmPartes(50, 12);
      vistas.push(n);
      return n;
    });
    expect(vistas[0]).toBe(12);
    expect(result.current).toBe(50);
  });

  it("lista curta sai inteira", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(renderHook(() => useLinhasEmPartes(3, 12)).result.current).toBe(3);
  });
});
