/**
 * @vitest-environment jsdom
 */
import { QueryClient } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const ler = vi.fn(async (id: string) => ({
  data: [1, 2, 3, 4, 5].map((n) => ({ id: `${id}-${n}`, type: n === 1 ? "text" : "image" })),
}));
vi.mock("@/hooks/inbox/useMessagesRealtime", () => ({
  lerPaginaDeMensagens: (id: string) => ler(id),
}));

import { adiantarFios } from "./adiantar-fios";

describe("fios adiantados", () => {
  const fotos: string[] = [];
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal(
      "Image",
      class {
        set src(v: string) {
          fotos.push(v);
        }
      },
    );
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
    fotos.length = 0;
  });

  it("guarda o fio e pede só as três últimas fotos de cada conversa", async () => {
    const qc = new QueryClient();
    adiantarFios(qc, ["a", "b"]);
    await vi.advanceTimersByTimeAsync(1000);
    expect(qc.getQueryData(["messages", "a"])).toBeDefined();
    expect(qc.getQueryData(["messages", "b"])).toBeDefined();
    expect(fotos).toHaveLength(6);
    expect(fotos).toContain("/api/v1/messages/a-5/media?mini=1");
    expect(fotos).not.toContain("/api/v1/messages/a-2/media?mini=1");
  });

  it("não pede de novo o que já está guardado", async () => {
    const qc = new QueryClient();
    qc.setQueryData(["messages", "a"], { pages: [{ data: [] }], pageParams: [undefined] });
    adiantarFios(qc, ["a"]);
    await vi.advanceTimersByTimeAsync(1000);
    expect(ler).not.toHaveBeenCalled();
  });
});
