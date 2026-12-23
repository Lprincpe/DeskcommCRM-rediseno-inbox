import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useDepoisDaTela } from "./useDepoisDaTela";

afterEach(() => vi.useRealTimers());

describe("useDepoisDaTela", () => {
  it("só libera depois do prazo", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useDepoisDaTela(2000));
    expect(result.current).toBe(false);
    act(() => vi.advanceTimersByTime(1999));
    expect(result.current).toBe(false);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe(true);
  });
});
