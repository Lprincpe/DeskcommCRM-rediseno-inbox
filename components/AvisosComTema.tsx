"use client";

import { useSyncExternalStore } from "react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

// O Toaster mora FORA do `ThemeProvider` (ver `app/layout.tsx`), então o tema é
// lido do próprio `<html data-theme>`, que o provider e o script inicial mantêm.
function inscrever(aoMudar: () => void) {
  const observador = new MutationObserver(aoMudar);
  observador.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => observador.disconnect();
}

const lerTema = () =>
  document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";

/** Avisos flutuantes no tema do CRM: sem `theme`, o Sonner os desenha sempre claros. */
export function Toaster(props: ToasterProps) {
  const tema = useSyncExternalStore(inscrever, lerTema, () => "light" as const);
  return <Sonner theme={tema} {...props} />;
}
