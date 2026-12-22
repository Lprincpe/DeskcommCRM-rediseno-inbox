import { useCallback, useRef, useState } from "react";

/**
 * `true` a partir do momento em que o elemento chega perto da tela. Serve para
 * só pedir a foto de quem está à vista: a lista monta 50 linhas e o Radix baixa
 * a imagem assim que o `AvatarImage` monta (`loading="lazy"` não alcança).
 * Começa em `false` no servidor e no cliente (hidratação igual); sem
 * `IntersectionObserver`, vira `true` quando o elemento monta.
 */
export function useNaTela(): [(no: Element | null) => void, boolean] {
  const [naTela, setNaTela] = useState(false);
  const observador = useRef<IntersectionObserver | null>(null);
  const ref = useCallback((no: Element | null) => {
    observador.current?.disconnect();
    observador.current = null;
    if (!no) return;
    if (typeof IntersectionObserver === "undefined") {
      setNaTela(true);
      return;
    }
    observador.current = new IntersectionObserver(
      (entradas) => {
        if (!entradas.some((e) => e.isIntersecting)) return;
        setNaTela(true);
        observador.current?.disconnect();
      },
      { rootMargin: "200px" },
    );
    observador.current.observe(no);
  }, []);
  return [ref, naTela];
}
