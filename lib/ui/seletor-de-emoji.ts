/** O seletor de emoji segue o tema e o idioma da tela, não os do sistema. */
export function temaDoSeletor(): "dark" | "light" {
  return typeof document !== "undefined" && document.documentElement.getAttribute("data-theme") === "dark"
    ? "dark"
    : "light";
}

export function idiomaDoSeletor(idioma: string): "es" | "en" | "pt" {
  return idioma.startsWith("es") ? "es" : idioma.startsWith("en") ? "en" : "pt";
}

/** Traz o seletor antes do clique (ponteiro em cima ou foco), para abrir sem espera. */
export function adiantarSeletorDeEmoji(): void {
  void import("@emoji-mart/react").catch(() => undefined);
  void import("@emoji-mart/data").catch(() => undefined);
}
