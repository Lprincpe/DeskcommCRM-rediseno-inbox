import { useSyncExternalStore } from "react";

const semAssinatura = () => () => {};
const ehMac = () => /Mac|iPhone|iPad/.test(navigator.platform);

/**
 * O nome da tecla modificadora neste computador: "⌘" no Mac, "Ctrl " no resto.
 * No servidor não há navegador: sai "Ctrl ", e o Mac corrige ao hidratar.
 */
export function useTeclaDeAtalho(): string {
  return useSyncExternalStore(semAssinatura, ehMac, () => false) ? "⌘" : "Ctrl ";
}
