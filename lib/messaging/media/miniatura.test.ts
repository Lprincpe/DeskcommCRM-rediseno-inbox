// @vitest-environment node
import { createCanvas, loadImage } from "@napi-rs/canvas";
import { describe, expect, it } from "vitest";

import { miniatura, temMiniatura } from "./miniatura";

describe("miniatura", () => {
  it("reduz a foto grande mantendo a proporção", async () => {
    const menor = await miniatura(await createCanvas(1080, 810).encode("png"));
    const imagem = await loadImage(menor!);
    expect([imagem.width, imagem.height]).toEqual([640, 480]);
  });

  it("foto pequena, arquivo ilegível e outros tipos ficam como estão", async () => {
    expect(await miniatura(await createCanvas(200, 200).encode("png"))).toBeNull();
    expect(await miniatura(Buffer.from("nao e foto"))).toBeNull();
    expect(temMiniatura("image/gif")).toBe(false);
    expect(temMiniatura("image/jpeg")).toBe(true);
  });
});
