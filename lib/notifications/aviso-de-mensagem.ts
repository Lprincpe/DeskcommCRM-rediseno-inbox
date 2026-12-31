/**
 * O aviso de mensagem nova dentro do app: um só (nunca empilha), com a foto de
 * quem escreveu e o tempo que a pessoa escolheu.
 *
 * No computador é um cartão pequeno em cima, à direita; no celular, só a foto
 * num círculo com um ponto azul. Os dois abrem a conversa.
 */
import { createElement } from "react";
import { toast } from "sonner";

import { descricaoComCanal } from "@/lib/channels/marca-do-canal";
import { traduzir } from "@/lib/i18n/dicionario";
import type { Idioma } from "@/lib/i18n/idiomas";
import { abrirNoApp } from "@/lib/navigation/abrir-no-app";
import { aderecosDoAviso } from "@/lib/notifications/marca-do-aviso";

import { lerTempoDoAviso } from "./tempo-do-aviso";

export interface AvisoDeMensagem {
  title: string;
  body: string;
  href?: string;
  icon?: string;
  canal?: string;
  corPorCanal?: boolean;
}

let atual: string | null = null;
let semVer = 0;
let sequencia = 0;

function fechou(id: string): void {
  if (id !== atual) return;
  atual = null;
  semVer = 0;
}

function foto(url: string | undefined, nome: string, tamanho: number) {
  const estilo = { width: tamanho, height: tamanho, borderRadius: "9999px", flexShrink: 0 };
  return url
    ? createElement("img", { src: url, alt: "", style: { ...estilo, objectFit: "cover" } })
    : createElement(
        "span",
        {
          "aria-hidden": true,
          style: {
            ...estilo,
            display: "grid",
            placeItems: "center",
            background: "var(--color-surface-elevated)",
            color: "var(--color-text)",
            fontWeight: 600,
          },
        },
        nome.trim().charAt(0).toUpperCase(),
      );
}

export function mostrarAvisoDeMensagem(aviso: AvisoDeMensagem, idioma: Idioma): void {
  const anterior = atual;
  const id = `aviso-de-mensagem-${++sequencia}`;
  atual = id;
  semVer += 1;
  // Id novo a cada mensagem para o tempo recomeçar; o anterior sai.
  if (anterior) toast.dismiss?.(anterior);

  const tempo = lerTempoDoAviso();
  const base = {
    id,
    duration: tempo,
    onDismiss: () => fechou(id),
    onAutoClose: () => fechou(id),
  };
  const abrir = () => {
    fechou(id);
    if (aviso.href) abrirNoApp(aviso.href);
  };

  if (window.matchMedia?.("(max-width: 1023px)").matches) {
    toast.custom?.(
      () =>
        createElement(
          "button",
          {
            type: "button",
            "aria-label": `${aviso.title}: ${traduzir("Abrir conversa", idioma)}`,
            onClick: () => {
              toast.dismiss(id);
              abrir();
            },
            style: { position: "relative", marginLeft: "auto", display: "block" },
          },
          foto(aviso.icon, aviso.title, 40),
          createElement("span", {
            "aria-hidden": true,
            style: {
              position: "absolute",
              top: 0,
              right: 0,
              width: 12,
              height: 12,
              borderRadius: "9999px",
              background: "var(--color-accent)",
              border: "2px solid var(--color-surface)",
            },
          }),
        ),
      { ...base, position: "top-right" },
    );
    return;
  }

  const texto = aviso.canal == null ? aviso.body : descricaoComCanal(aviso.body, aviso.canal, idioma);
  const marca = aderecosDoAviso(aviso.canal, aviso.corPorCanal !== false);
  toast(aviso.title, {
    ...base,
    description:
      semVer > 1 ? `${texto} · ${semVer} ${traduzir("mensagens sem ver", idioma)}` : texto,
    action: aviso.href ? { label: traduzir("Abrir conversa", idioma), onClick: abrir } : undefined,
    // Sem prazo, a pessoa precisa de um X.
    closeButton: tempo === Infinity,
    className: "aviso-de-mensagem",
    position: "top-right",
    ...(marca ?? {}),
    // A foto no lugar do logo; a faixa e o nome da rede continuam dizendo o canal.
    ...(aviso.icon ? { icon: foto(aviso.icon, aviso.title, 32) } : {}),
  });
}
