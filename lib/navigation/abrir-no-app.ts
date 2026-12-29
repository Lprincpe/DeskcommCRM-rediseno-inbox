/**
 * Abrir uma tela do app a partir de um aviso SEM recarregar o CRM inteiro.
 * O `AppShell` registra o roteador; sem ele (fora do app, teste) vale a carga
 * completa de sempre.
 */
let navegar: ((caminho: string) => void) | null = null;

export function registrarNavegador(fn: (caminho: string) => void): () => void {
  navegar = fn;
  return () => {
    if (navegar === fn) navegar = null;
  };
}

export function abrirNoApp(href: string): void {
  if (navegar) {
    const url = new URL(href, window.location.origin);
    if (url.origin === window.location.origin && url.pathname.startsWith("/app/")) {
      navegar(url.pathname + url.search);
      return;
    }
  }
  window.location.assign(href);
}
