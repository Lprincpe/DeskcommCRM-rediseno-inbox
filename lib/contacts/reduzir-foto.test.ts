// @vitest-environment node
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { describe, expect, it } from "vitest";

import { LADO_DA_FOTO, reduzirFoto } from "./reduzir-foto";

describe("reduzirFoto", () => {
  it("reduz a foto do WhatsApp a um quadrado pequeno", async () => {
    const tela = createCanvas(640, 480);
    const c = tela.getContext("2d");
    for (let x = 0; x < 640; x += 8) {
      c.fillStyle = `hsl(${x % 360} 70% 50%)`;
      c.fillRect(x, 0, 8, 480);
    }
    const original = await tela.encode("jpeg", 95);
    const menor = await reduzirFoto(original);
    const imagem = await loadImage(menor);
    expect([imagem.width, imagem.height]).toEqual([LADO_DA_FOTO, LADO_DA_FOTO]);
    expect(menor.length).toBeLessThan(original.length / 3);
  });

  it("o que não é imagem sai como entrou", async () => {
    const lixo = Buffer.from("nao e foto");
    expect(await reduzirFoto(lixo)).toBe(lixo);
  });
});
