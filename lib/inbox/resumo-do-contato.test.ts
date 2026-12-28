import { QueryClient } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/lib/api/client";

import { adiantarResumos, chaveDoResumo } from "./resumo-do-contato";

describe("adiantarResumos", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("guarda o resumo de quem falta e não repete quem já tem", async () => {
    vi.useFakeTimers();
    const get = vi.spyOn(apiClient, "get").mockImplementation(async (url) => ({ data: { url } }) as never);
    const qc = new QueryClient();
    qc.setQueryData(chaveDoResumo("a"), { ja: true });

    adiantarResumos(qc, ["a", "b", "c"]);
    await vi.advanceTimersByTimeAsync(1_000); // sem rodar o descarte de 10 min

    expect(get.mock.calls.map((c) => c[0])).toEqual([
      "/api/v1/contacts/b/crm-summary",
      "/api/v1/contacts/c/crm-summary",
    ]);
    expect(qc.getQueryData(chaveDoResumo("b"))).toEqual({ url: "/api/v1/contacts/b/crm-summary" });
    qc.clear();
  });
});
