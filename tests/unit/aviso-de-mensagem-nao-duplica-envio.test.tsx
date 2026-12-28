import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

const canal = vi.hoisted(() => ({ onChange: null as ((p: unknown) => void) | null }));

vi.mock("@/lib/notifications/push_client", () => ({ syncPushSubscription: vi.fn() }));
vi.mock("@/lib/notifications/deliver", () => ({ entregarAviso: vi.fn() }));
vi.mock("@/hooks/auth/AuthProvider", () => ({ useActiveOrg: () => ({ orgId: "org-1" }) }));
vi.mock("@/hooks/notifications/OpenConversationContext", () => ({
  getOpenConversationId: () => "c1",
}));
vi.mock("@/hooks/realtime/useRealtimeChannel", () => ({
  useRealtimeChannel: (opts: { onChange: (p: unknown) => void }) => {
    canal.onChange = opts.onChange;
    return { status: "subscribed", ultimaEntrega: { current: null } };
  },
}));

import { useInboundMessageAlerts } from "@/hooks/notifications/useInboundMessageAlerts";

function corpos(direction: string) {
  const qc = new QueryClient();
  qc.setQueryData(["messages", "c1"], {
    pages: [{ data: [{ id: "temp-1", body: "oi", metadata: { _optimistic: true } }] }],
    pageParams: [undefined],
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
  renderHook(() => useInboundMessageAlerts(), { wrapper });
  canal.onChange!({
    eventType: "INSERT",
    table: "messages",
    new: { id: "m1", conversation_id: "c1", direction, body: "oi" },
  });
  const fio = qc.getQueryData<{ pages: { data: { id: string }[] }[] }>(["messages", "c1"]);
  return fio!.pages[0]!.data.map((m) => m.id);
}

describe("o canal de avisos não duplica o que a pessoa envia", () => {
  it("mensagem que SAI fica só no balão provisório", () => {
    expect(corpos("outbound")).toEqual(["temp-1"]);
  });

  it("mensagem que CHEGA entra no fio na hora", () => {
    expect(corpos("inbound")).toEqual(["temp-1", "m1"]);
  });
});
