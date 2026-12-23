import { logger } from "@/lib/logger";

/** A lista mostra 40 px; o dobro da maior exibição cobre telas retina. */
export const LADO_DA_FOTO = 160;

/**
 * Corta no quadrado central e reduz a foto do WhatsApp (640 px) antes de
 * guardar. Sem o `@napi-rs/canvas`, ou com imagem que ele não lê, guarda como veio.
 */
export async function reduzirFoto(original: Buffer): Promise<Buffer> {
  try {
    const { createCanvas, loadImage } = await import("@napi-rs/canvas");
    const imagem = await loadImage(original);
    const corte = Math.min(imagem.width, imagem.height);
    if (corte <= LADO_DA_FOTO) return original;
    const tela = createCanvas(LADO_DA_FOTO, LADO_DA_FOTO);
    tela
      .getContext("2d")
      .drawImage(imagem, (imagem.width - corte) / 2, (imagem.height - corte) / 2, corte, corte, 0, 0, LADO_DA_FOTO, LADO_DA_FOTO);
    return await tela.encode("jpeg", 82);
  } catch (erro) {
    logger.warn("[contact-avatars] foto guardada sem reduzir", {
      detail: erro instanceof Error ? erro.message : String(erro),
    });
    return original;
  }
}
