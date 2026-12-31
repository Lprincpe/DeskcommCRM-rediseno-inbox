import { describe, expect, it } from "vitest";
import { lerDaMensagem } from "./ler-da-mensagem";

const campos = [
  { key: "aluno", label: "Alumno", type: "text" },
  { key: "dni", label: "DNI alumno", type: "text" },
  { key: "nasc", label: "Fecha de nacimiento", type: "date" },
  { key: "turno", label: "Turno", type: "select", options: [{ value: "manha", label: "Mañana" }] },
  { key: "valor", label: "Valor", type: "currency" },
];

describe("ler da mensagem", () => {
  it("casa rótulo sem ligar para acento, caixa e negrito", () => {
    const texto = "*Alumno:* Juan Pérez\ndni ALUMNO: 71234567\nFecha de nacimiento: 5/3/2015\nTurno: manana";
    expect(lerDaMensagem([texto], campos)).toEqual({
      aluno: "Juan Pérez",
      dni: "71234567",
      nasc: "2015-03-05",
      turno: "manha",
    });
  });

  it("ignora o que não serve e fica com o último escrito", () => {
    const textos = ["Alumno: Ana\nFecha de nacimiento: 31/02/2015", "Alumno: Luz\nValor: 100\nTurno: noite\nhola"];
    expect(lerDaMensagem(textos, campos)).toEqual({ aluno: "Luz" });
  });
});
