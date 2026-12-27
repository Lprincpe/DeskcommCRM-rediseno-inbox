/**
 * Encolhe a foto no navegador antes de subir: a do celular passa de vários MB e
 * o WhatsApp a reduz de qualquer forma. Qualquer falha devolve o original.
 */
const LADO_MAXIMO = 1600;
const A_PARTIR_DE = 300 * 1024;

export async function reduzirFoto(arquivo: File): Promise<File> {
  // GIF fica de fora (perderia a animação).
  if (!/^image\/(jpeg|png|webp)$/.test(arquivo.type) || arquivo.size < A_PARTIR_DE) return arquivo;
  if (typeof createImageBitmap !== "function") return arquivo;
  try {
    const imagem = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
    const escala = Math.min(1, LADO_MAXIMO / Math.max(imagem.width, imagem.height));
    const tela = document.createElement("canvas");
    tela.width = Math.round(imagem.width * escala);
    tela.height = Math.round(imagem.height * escala);
    const desenho = tela.getContext("2d");
    if (!desenho) return arquivo;
    // JPEG não tem transparência: sem o fundo branco ela sairia preta.
    desenho.fillStyle = "#fff";
    desenho.fillRect(0, 0, tela.width, tela.height);
    desenho.drawImage(imagem, 0, 0, tela.width, tela.height);
    imagem.close();
    const blob = await new Promise<Blob | null>((resolve) => tela.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob || blob.size >= arquivo.size) return arquivo;
    return new File([blob], arquivo.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return arquivo;
  }
}
