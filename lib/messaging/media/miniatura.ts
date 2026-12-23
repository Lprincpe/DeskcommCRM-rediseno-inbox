import { logger } from "@/lib/logger";

/** A bolha mostra ~205 px; o dobro cobre tela retina. */
export const LARGURA_DA_MINIATURA = 480;
const TIPOS = new Set(["image/jpeg", "image/png", "image/webp"]);
/** Acima disto, decodificar custa memória demais no servidor: vai o original. */
const TETO_BYTES = 8 * 1024 * 1024;

export function temMiniatura(mime: string | null): boolean {
  return TIPOS.has((mime ?? "").split(";")[0]!.trim().toLowerCase());
}

/**
 * A foto reduzida em WebP (mantém transparência), ou `null` quando não vale a
 * pena ou não dá — quem chama serve o original. Nada é guardado: não há uma
 * segunda cópia para a anonimização e a retenção perseguirem.
 */
export async function miniatura(original: Buffer): Promise<Buffer | null> {
  if (original.length > TETO_BYTES) return null;
  try {
    const { createCanvas, loadImage } = await import("@napi-rs/canvas");
    const imagem = await loadImage(original);
    // O menor lado fica com a largura pedida: a bolha corta num quadrado.
    const escala = LARGURA_DA_MINIATURA / Math.min(imagem.width, imagem.height);
    if (escala >= 1) return null;
    const largura = Math.round(imagem.width * escala);
    const altura = Math.round(imagem.height * escala);
    const tela = createCanvas(largura, altura);
    tela.getContext("2d").drawImage(imagem, 0, 0, largura, altura);
    return await tela.encode("webp", 80);
  } catch (erro) {
    logger.warn("messages.media.miniatura_falhou", {
      erro: erro instanceof Error ? erro.message : String(erro),
    });
    return null;
  }
}
