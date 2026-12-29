"use client";

import { useContext, useEffect } from "react";
import { AppRouterContext } from "next/dist/shared/lib/app-router-context.shared-runtime";

import { abrirNoApp, registrarNavegador } from "@/lib/navigation/abrir-no-app";

/** Clique na bandeja: o SW manda `notify-open` se `WindowClient.navigate` não existir. */
export function useNotifyOpenFromServiceWorker(): void {
  // Pelo contexto, e não por `useRouter`: sem roteador (teste da casca) nada quebra.
  const router = useContext(AppRouterContext);
  useEffect(() => {
    if (!router) return;
    return registrarNavegador((caminho) => router.push(caminho));
  }, [router]);
  useEffect(() => {
    if (typeof navigator === "undefined" || !navigator.serviceWorker) return;
    const onMsg = (event: MessageEvent) => {
      const data = event.data as { type?: unknown; href?: unknown } | null;
      if (data?.type !== "notify-open" || typeof data.href !== "string") return;
      if (!data.href.startsWith(window.location.origin)) return;
      abrirNoApp(data.href);
    };
    navigator.serviceWorker.addEventListener("message", onMsg);
    return () => navigator.serviceWorker.removeEventListener("message", onMsg);
  }, []);
}
